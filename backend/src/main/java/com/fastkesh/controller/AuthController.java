package com.fastkesh.controller;

import com.fastkesh.dto.ErrorResponse;
import com.fastkesh.dto.response.AccountResponse;
import com.fastkesh.dto.response.LoginResponse;
import com.fastkesh.dto.response.MessageResponse;
import com.fastkesh.dto.response.MfaChallengeResponse;
import com.fastkesh.entity.AgentStatus;
import com.fastkesh.entity.MerchantStatus;
import com.fastkesh.entity.SystemUser;
import com.fastkesh.entity.UserSession;
import com.fastkesh.repository.AgentProfileRepository;
import com.fastkesh.repository.MerchantRepository;
import com.fastkesh.repository.SystemUserRepository;
import com.fastkesh.repository.UserSessionRepository;
import com.fastkesh.service.DeviceParser;
import com.fastkesh.service.JwtService;
import com.fastkesh.service.LoginAttemptService;
import com.fastkesh.util.Hashing;
import dev.samstevens.totp.code.CodeVerifier;
import dev.samstevens.totp.code.DefaultCodeGenerator;
import dev.samstevens.totp.code.DefaultCodeVerifier;
import dev.samstevens.totp.time.SystemTimeProvider;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.web.bind.annotation.*;

import java.time.Duration;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

/**
 * AuthController — login, the signed-in user's identity, and session listing.
 *
 * MFA enrolment lives in {@link UserProfileController} under {@code /api/user/mfa/*};
 * this controller only <em>verifies</em> a TOTP code as part of login.
 */
@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
@Slf4j
public class AuthController {

    private final SystemUserRepository userRepo;
    private final JwtService jwtService;
    private final AuthenticationManager authenticationManager;
    private final UserSessionRepository sessionRepo;
    private final DeviceParser deviceParser;
    private final UserDetailsService userDetailsService;
    private final MerchantRepository merchantRepo;
    private final AgentProfileRepository agentRepo;
    private final LoginAttemptService loginAttempts;

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody Map<String, String> req, HttpServletRequest request) {
        String email = req.get("email");
        String password = req.get("password");
        String mfaCode = req.get("mfaCode");
        String requestedRole = req.get("requiredRole");
        String ip = request.getRemoteAddr();

        // Brute-force throttle: too many recent failures for this account or IP.
        Optional<Duration> blocked = loginAttempts.blockedFor(email, ip);
        if (blocked.isPresent()) {
            long minutes = Math.max(1, (blocked.get().toSeconds() + 59) / 60);
            log.warn("[Auth] Throttled sign-in for {} from {}", email, ip);
            return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                    .header("Retry-After", String.valueOf(blocked.get().toSeconds()))
                    .body(ErrorResponse.of(HttpStatus.TOO_MANY_REQUESTS,
                            "Too many failed sign-in attempts. Try again in " + minutes + " minute"
                                    + (minutes == 1 ? "" : "s") + ".", request.getRequestURI()));
        }

        // Throws BadCredentialsException on a bad password — handled globally as 401.
        try {
            authenticationManager.authenticate(new UsernamePasswordAuthenticationToken(email, password));
        } catch (AuthenticationException e) {
            loginAttempts.recordFailure(email, ip);
            throw e;
        }

        SystemUser user = userRepo.findByEmail(email)
                .orElseThrow(() -> new UsernameNotFoundException("User not found"));

        // Strict portal isolation: the account's role must match the portal it is signing into.
        if (requestedRole == null || !requestedRole.equals(user.getRole())) {
            log.warn("[Auth] Portal role mismatch: {} has role {} but requested {}",
                    email, user.getRole(), requestedRole);
            throw new AccessDeniedException("Your account does not have permission to access this portal.");
        }

        // The login row can be disabled by an admin.
        if (!user.isActive()) {
            log.warn("[Auth] Disabled account attempted login: {}", email);
            throw new AccessDeniedException("This account has been disabled. Contact your administrator.");
        }

        // A suspended merchant / agent PROFILE blocks portal access even though the
        // login credentials are still valid.
        if ("MERCHANT".equals(user.getRole())) {
            merchantRepo.findByContactEmailIgnoreCase(email)
                    .filter(m -> m.getStatus() == MerchantStatus.SUSPENDED)
                    .ifPresent(m -> {
                        log.warn("[Auth] Suspended merchant attempted login: {}", email);
                        throw new AccessDeniedException("This merchant account has been suspended. Contact support.");
                    });
        } else if ("AGENT".equals(user.getRole())) {
            agentRepo.findByEmailIgnoreCase(email)
                    .filter(a -> a.getStatus() == AgentStatus.SUSPENDED || a.getStatus() == AgentStatus.REJECTED)
                    .ifPresent(a -> {
                        log.warn("[Auth] Suspended agent attempted login: {}", email);
                        throw new AccessDeniedException("This agent account has been suspended. Contact support.");
                    });
        }

        if (user.isTwoFactorEnabled()) {
            if (mfaCode == null || mfaCode.isEmpty()) {
                return ResponseEntity.status(HttpStatus.ACCEPTED).body(MfaChallengeResponse.required());
            }
            CodeVerifier verifier = new DefaultCodeVerifier(new DefaultCodeGenerator(), new SystemTimeProvider());
            if (!verifier.isValidCode(user.getTwoFactorSecret(), mfaCode)) {
                loginAttempts.recordFailure(email, ip); // the 2FA code space is small — count guesses
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                        .body(ErrorResponse.of(HttpStatus.UNAUTHORIZED, "Invalid MFA code", request.getRequestURI()));
            }
        }

        loginAttempts.recordSuccess(email);

        String userAgent = request.getHeader("User-Agent");

        // Replace any prior session from the same device + IP.
        sessionRepo.findByUserEmailAndIpAddressAndUserAgentAndRevokedFalse(email, ip, userAgent)
                .forEach(s -> { s.setRevoked(true); sessionRepo.save(s); });

        UserSession session = new UserSession();
        session.setUserEmail(email);
        session.setIpAddress(ip);
        session.setUserAgent(userAgent);
        session.setDevice(deviceParser.parseDevice(userAgent));
        session.setTokenHash("pending");
        sessionRepo.save(session);

        UserDetails userDetails = userDetailsService.loadUserByUsername(email);
        String token = jwtService.generateToken(userDetails, session.getId().toString());

        session.setTokenHash(Hashing.sha256Hex(token));
        sessionRepo.save(session);

        user.setLastLogin(java.time.LocalDateTime.now());
        userRepo.save(user);

        return ResponseEntity.ok(LoginResponse.of(token, session.getId(), user));
    }

    @GetMapping("/me")
    public ResponseEntity<AccountResponse> me(
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        try {
            String email = jwtService.extractUsername(authHeader.substring(7));
            return userRepo.findByEmail(email)
                    .map(user -> ResponseEntity.ok(AccountResponse.from(user)))
                    .orElseGet(() -> ResponseEntity.status(HttpStatus.UNAUTHORIZED).build());
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
    }

    @GetMapping("/sessions")
    public java.util.List<UserSession> getSessions() {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        return sessionRepo.findByUserEmailAndRevokedFalseOrderByLastActiveAtDesc(email);
    }

    @PostMapping("/sessions/{id}/revoke")
    public ResponseEntity<?> revokeSession(@PathVariable UUID id) {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        UserSession session = sessionRepo.findById(id).orElseThrow();
        if (!session.getUserEmail().equals(email)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }
        session.setRevoked(true);
        sessionRepo.save(session);
        return ResponseEntity.ok(MessageResponse.of("Session revoked successfully"));
    }
}
