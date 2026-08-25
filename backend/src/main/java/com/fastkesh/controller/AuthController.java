package com.fastkesh.controller;

import com.fastkesh.entity.SystemUser;
import com.fastkesh.repository.SystemUserRepository;
import com.fastkesh.service.JwtService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.web.bind.annotation.*;


import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Map;
import java.util.UUID;

import dev.samstevens.totp.secret.SecretGenerator;
import dev.samstevens.totp.secret.DefaultSecretGenerator;
import dev.samstevens.totp.qr.QrData;

import dev.samstevens.totp.code.CodeVerifier;
import dev.samstevens.totp.code.DefaultCodeVerifier;
import dev.samstevens.totp.code.DefaultCodeGenerator;


@RestController
@RequestMapping("/api/auth")
@Slf4j
public class AuthController {

    private final SystemUserRepository adminRepo;
    private final JwtService jwtService;
    private final AuthenticationManager authenticationManager;
    private final com.fastkesh.repository.UserSessionRepository sessionRepo;
    private final com.fastkesh.service.DeviceParser deviceParser;
    private final org.springframework.security.core.userdetails.UserDetailsService userDetailsService;

    public AuthController(SystemUserRepository adminRepo, JwtService jwtService, 
                          AuthenticationManager authenticationManager,
                          com.fastkesh.repository.UserSessionRepository sessionRepo,
                          com.fastkesh.service.DeviceParser deviceParser,
                          org.springframework.security.core.userdetails.UserDetailsService userDetailsService) {
        this.adminRepo = adminRepo;
        this.jwtService = jwtService;
        this.authenticationManager = authenticationManager;
        this.sessionRepo = sessionRepo;
        this.deviceParser = deviceParser;
        this.userDetailsService = userDetailsService;
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody Map<String, String> req, jakarta.servlet.http.HttpServletRequest request) {
        String email = req.get("email");
        String password = req.get("password");
        String mfaCode = req.get("mfaCode");
        
        try {
            authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(email, password)
            );

            SystemUser user = adminRepo.findByEmail(email)
                    .orElseThrow(() -> new UsernameNotFoundException("User not found"));

            // 🛡️ [Strict Portal Isolation] 
            // Verify that the user's role matches the portal they are trying to access
            String requestedRole = req.get("requiredRole");
            if (requestedRole == null || !requestedRole.equals(user.getRole())) {
                log.warn("🚨 [Auth] Role Mismatch: User {} tried to access portal requiring {} but has role {}", 
                         email, requestedRole, user.getRole());
                return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of(
                    "error", "Unauthorized: Your account does not have permission to access this portal."
                ));
            }

            // Check if MFA is required
            if (user.isTwoFactorEnabled() && (mfaCode == null || mfaCode.isEmpty())) {
                return ResponseEntity.status(HttpStatus.ACCEPTED).body(Map.of(
                    "requiresMfa", true,
                    "message", "MFA code required"
                ));
            }

            if (user.isTwoFactorEnabled()) {
                CodeVerifier verifier = new DefaultCodeVerifier(new DefaultCodeGenerator(), new dev.samstevens.totp.time.SystemTimeProvider());
                if (!verifier.isValidCode(user.getTwoFactorSecret(), mfaCode)) {
                    return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Invalid MFA code"));
                }
            }

            // Revoke existing sessions for same device + IP combination
            String userAgent = request.getHeader("User-Agent");
            String ip = request.getRemoteAddr();
            
            sessionRepo.findByUserEmailAndIpAddressAndUserAgentAndRevokedFalse(email, ip, userAgent)
                    .forEach(s -> {
                        s.setRevoked(true);
                        sessionRepo.save(s);
                    });

            com.fastkesh.entity.UserSession session = new com.fastkesh.entity.UserSession();
            session.setUserEmail(email);
            session.setIpAddress(ip);
            session.setUserAgent(userAgent);
            session.setDevice(deviceParser.parseDevice(userAgent));
            session.setTokenHash("pending");
            sessionRepo.save(session);

            UserDetails userDetails = userDetailsService.loadUserByUsername(email);
            String token = jwtService.generateToken(userDetails, session.getId().toString());

            session.setTokenHash(sha256Hex(token));
            sessionRepo.save(session);

            user.setLastLogin(java.time.LocalDateTime.now());
            adminRepo.save(user);

            return ResponseEntity.ok(Map.of(
                    "token", token,
                    "sessionId", session.getId(),
                    "user", Map.of(
                            "email", user.getEmail(),
                            "fullName", user.getFullName(),
                            "role", user.getRole() != null ? user.getRole() : "ADMIN"
                    )
            ));
        } catch (BadCredentialsException e) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Invalid credentials"));
        } catch (Exception e) {
            log.error("💥 [Auth] Login error: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(Map.of("error", e.getMessage()));
        }
    }

    @GetMapping("/me")
    public ResponseEntity<?> me(@RequestHeader(value = "Authorization", required = false) String authHeader) {
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        try {
            String token = authHeader.substring(7);
            String email = jwtService.extractUsername(token);
            SystemUser user = adminRepo.findByEmail(email)
                    .orElseThrow(() -> new RuntimeException("User not found"));

            Map<String, Object> response = new java.util.HashMap<>();
            response.put("id",               user.getId());
            response.put("email",            user.getEmail());
            response.put("fullName",         user.getFullName());
            response.put("phone",            user.getPhone() != null ? user.getPhone() : "");
            response.put("role",             user.getRole() != null ? user.getRole() : "SUPER_ADMIN");
            response.put("timezone",         user.getTimezone() != null ? user.getTimezone() : "UTC");
            response.put("language",         user.getLanguage() != null ? user.getLanguage() : "en");
            response.put("twoFactorEnabled",  user.isTwoFactorEnabled());
            response.put("isActive",          user.isActive());
            response.put("mustChangePassword", user.isMustChangePassword());
            response.put("lastLogin",         user.getLastLogin() != null ? user.getLastLogin().toString() : null);
            response.put("createdAt",         user.getCreatedAt() != null ? user.getCreatedAt().toString() : null);
            
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
    }
    @GetMapping("/sessions")
    public ResponseEntity<?> getSessions() {
        String email = org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication().getName();
        return ResponseEntity.ok(sessionRepo.findByUserEmailAndRevokedFalseOrderByLastActiveAtDesc(email));
    }

    @PostMapping("/sessions/{id}/revoke")
    public ResponseEntity<?> revokeSession(@PathVariable UUID id) {
        String email = org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication().getName();
        java.util.UUID sessionUuid = java.util.Objects.requireNonNull(id);
        com.fastkesh.entity.UserSession session = sessionRepo.findById(sessionUuid).orElseThrow();
        
        if (!session.getUserEmail().equals(email)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }

        session.setRevoked(true);
        sessionRepo.save(session);
        return ResponseEntity.ok(Map.of("message", "Session revoked successfully"));
    }

    @PostMapping("/mfa/setup")
    public ResponseEntity<?> setupMfa() {
        String email = org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication().getName();
        SystemUser user = adminRepo.findByEmail(email).orElseThrow();
        
        SecretGenerator generator = new DefaultSecretGenerator();
        String secret = generator.generate();
        user.setTwoFactorSecret(secret);
        adminRepo.save(user);

        QrData data = new QrData.Builder()
                .label(email)
                .issuer("FastKesh")
                .secret(secret)
                .digits(6)
                .period(30)
                .algorithm(dev.samstevens.totp.code.HashingAlgorithm.SHA1)
                .build();

        return ResponseEntity.ok(Map.of(
                "secret", secret,
                "qrUri", data.getUri()
        ));
    }

    @PostMapping("/mfa/verify")
    public ResponseEntity<?> verifyMfa(@RequestBody Map<String, String> body) {
        String email = org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication().getName();
        SystemUser user = adminRepo.findByEmail(email).orElseThrow();
        String code = body.get("code");

        CodeVerifier verifier = new DefaultCodeVerifier(new DefaultCodeGenerator(), new dev.samstevens.totp.time.SystemTimeProvider());
        if (verifier.isValidCode(user.getTwoFactorSecret(), code)) {
            user.setTwoFactorEnabled(true);
            adminRepo.save(user);
            return ResponseEntity.ok(Map.of("success", true));
        } else {
            return ResponseEntity.badRequest().body(Map.of("error", "Invalid MFA code"));
        }
    }

    @PostMapping("/mfa/disable")
    public ResponseEntity<?> disableMfa() {
        String email = org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication().getName();
        SystemUser user = adminRepo.findByEmail(email).orElseThrow();
        user.setTwoFactorEnabled(false);
        user.setTwoFactorSecret(null);
        adminRepo.save(user);
        return ResponseEntity.ok(Map.of("success", true));
    }

    private static String sha256Hex(String input) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(input.getBytes(StandardCharsets.UTF_8));
            StringBuilder hex = new StringBuilder(64);
            for (byte b : hash) hex.append(String.format("%02x", b));
            return hex.toString();
        } catch (Exception e) {
            throw new IllegalStateException("SHA-256 not available", e);
        }
    }
}
