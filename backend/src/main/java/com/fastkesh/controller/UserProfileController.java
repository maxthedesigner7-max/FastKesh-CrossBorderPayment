package com.fastkesh.controller;

import com.fastkesh.dto.ErrorResponse;
import com.fastkesh.dto.response.ActionResponse;
import com.fastkesh.dto.response.MessageResponse;
import com.fastkesh.dto.response.MfaSetupResponse;
import com.fastkesh.dto.response.ProfileResponse;
import com.fastkesh.entity.AuditAction;
import com.fastkesh.entity.SystemUser;
import com.fastkesh.entity.UserSession;
import com.fastkesh.repository.SystemUserRepository;
import com.fastkesh.repository.UserSessionRepository;
import com.fastkesh.service.AuditService;
import dev.samstevens.totp.code.CodeVerifier;
import dev.samstevens.totp.code.DefaultCodeGenerator;
import dev.samstevens.totp.code.DefaultCodeVerifier;
import dev.samstevens.totp.code.HashingAlgorithm;
import dev.samstevens.totp.qr.QrData;
import dev.samstevens.totp.secret.DefaultSecretGenerator;
import dev.samstevens.totp.time.SystemTimeProvider;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * UserProfileController — profile, password and MFA management shared by all portals.
 */
@RestController
@RequestMapping("/api/user")
@RequiredArgsConstructor
public class UserProfileController {

    private final SystemUserRepository userRepo;
    private final UserSessionRepository sessionRepo;
    private final PasswordEncoder passwordEncoder;
    private final AuditService auditService;

    private SystemUser current(Authentication auth) {
        return userRepo.findByEmail(auth.getName()).orElseThrow();
    }

    @GetMapping("/profile")
    public ProfileResponse getProfile(Authentication auth) {
        return ProfileResponse.from(current(auth));
    }

    @PutMapping("/profile")
    public MessageResponse updateProfile(Authentication auth, @RequestBody Map<String, String> body) {
        SystemUser user = current(auth);
        if (body.containsKey("fullName")) user.setFullName(body.get("fullName"));
        if (body.containsKey("phone")) user.setPhone(body.get("phone"));
        if (body.containsKey("timezone")) user.setTimezone(body.get("timezone"));
        if (body.containsKey("language")) user.setLanguage(body.get("language"));
        userRepo.save(user);
        auditService.log(AuditAction.UPDATE_PROFILE, "USER", user.getId().toString(), "Profile details updated");
        return MessageResponse.of("Profile updated successfully");
    }

    @PostMapping("/security/change-password")
    public ResponseEntity<?> changePassword(Authentication auth, @RequestBody Map<String, String> body,
                                            HttpServletRequest request) {
        SystemUser user = current(auth);
        String currentPw = body.get("currentPassword");
        String newPw = body.get("newPassword");

        if (!passwordEncoder.matches(currentPw, user.getPasswordHash())) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(ErrorResponse.of(HttpStatus.UNAUTHORIZED, "Incorrect current password", request.getRequestURI()));
        }
        if (newPw == null || newPw.length() < 12) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(ErrorResponse.of(HttpStatus.BAD_REQUEST, "New password must be at least 12 characters", request.getRequestURI()));
        }

        user.setPasswordHash(passwordEncoder.encode(newPw));
        user.setMustChangePassword(false);
        userRepo.save(user);
        auditService.log(AuditAction.CHANGE_PASSWORD, "USER", user.getId().toString(), "Password changed");
        return ResponseEntity.ok(MessageResponse.of("Password updated successfully"));
    }

    // ── MFA management ───────────────────────────────────────────────────────

    @PostMapping("/mfa/setup")
    public MfaSetupResponse setupMfa(Authentication auth) {
        SystemUser user = current(auth);
        String secret = new DefaultSecretGenerator().generate();
        user.setTwoFactorSecret(secret);
        userRepo.save(user);

        QrData data = new QrData.Builder()
                .label(user.getEmail())
                .issuer("FastKesh")
                .secret(secret)
                .digits(6)
                .period(30)
                .algorithm(HashingAlgorithm.SHA1)
                .build();
        return new MfaSetupResponse(secret, data.getUri());
    }

    @PostMapping("/mfa/verify")
    public ResponseEntity<?> verifyMfa(Authentication auth, @RequestBody Map<String, String> body,
                                       HttpServletRequest request) {
        SystemUser user = current(auth);
        CodeVerifier verifier = new DefaultCodeVerifier(new DefaultCodeGenerator(), new SystemTimeProvider());
        if (!verifier.isValidCode(user.getTwoFactorSecret(), body.get("code"))) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(ErrorResponse.of(HttpStatus.BAD_REQUEST, "Invalid MFA code", request.getRequestURI()));
        }
        user.setTwoFactorEnabled(true);
        userRepo.save(user);
        auditService.log(AuditAction.SYSTEM_CONFIG_CHANGE, "USER", user.getId().toString(), "MFA Enabled");
        return ResponseEntity.ok(ActionResponse.ok());
    }

    @PostMapping("/mfa/disable")
    public ActionResponse disableMfa(Authentication auth) {
        SystemUser user = current(auth);
        user.setTwoFactorEnabled(false);
        user.setTwoFactorSecret(null);
        userRepo.save(user);
        auditService.log(AuditAction.SYSTEM_CONFIG_CHANGE, "USER", user.getId().toString(), "MFA Disabled");
        return ActionResponse.ok();
    }

    // ── Sessions ────────────────────────────────────────────────────────────

    @GetMapping("/sessions")
    public List<UserSession> getSessions(Authentication auth) {
        return sessionRepo.findByUserEmailAndRevokedFalseOrderByLastActiveAtDesc(auth.getName());
    }

    @PostMapping("/sessions/{id}/revoke")
    public ResponseEntity<?> revokeSession(Authentication auth, @PathVariable UUID id) {
        UserSession session = sessionRepo.findById(id).orElseThrow();
        if (!session.getUserEmail().equals(auth.getName())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }
        session.setRevoked(true);
        sessionRepo.save(session);
        return ResponseEntity.ok(MessageResponse.of("Session revoked"));
    }
}
