package com.fastkesh.controller;

import com.fastkesh.entity.AuditAction;
import com.fastkesh.entity.SystemUser;
import com.fastkesh.repository.SystemUserRepository;
import com.fastkesh.repository.UserSessionRepository;
import com.fastkesh.service.AuditService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * UserProfileController — Centralized settings and security for ALL portals.
 */
@RestController
@RequestMapping("/api/user")
@RequiredArgsConstructor
public class UserProfileController {

    private final SystemUserRepository userRepo;
    private final UserSessionRepository sessionRepo;
    private final PasswordEncoder passwordEncoder;
    private final AuditService auditService;

    @GetMapping("/profile")
    public ResponseEntity<?> getProfile(Authentication auth) {
        SystemUser user = userRepo.findByEmail(auth.getName()).orElseThrow();
        
        Map<String, Object> profile = new HashMap<>();
        profile.put("id", user.getId());
        profile.put("email", user.getEmail());
        profile.put("fullName", user.getFullName());
        profile.put("phone", user.getPhone() != null ? user.getPhone() : "");
        profile.put("role", user.getRole());
        profile.put("timezone", user.getTimezone());
        profile.put("language", user.getLanguage());
        profile.put("twoFactorEnabled", user.isTwoFactorEnabled());
        profile.put("mustChangePassword", user.isMustChangePassword());
        profile.put("lastLogin", user.getLastLogin());
        
        return ResponseEntity.ok(profile);
    }

    // ── MFA Management ───────────────────────────────────────────────────────

    @PostMapping("/mfa/setup")
    public ResponseEntity<?> setupMfa(Authentication auth) {
        SystemUser user = userRepo.findByEmail(auth.getName()).orElseThrow();
        
        dev.samstevens.totp.secret.SecretGenerator generator = new dev.samstevens.totp.secret.DefaultSecretGenerator();
        String secret = generator.generate();
        user.setTwoFactorSecret(secret);
        userRepo.save(user);

        dev.samstevens.totp.qr.QrData data = new dev.samstevens.totp.qr.QrData.Builder()
                .label(user.getEmail())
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
    public ResponseEntity<?> verifyMfa(Authentication auth, @RequestBody Map<String, String> body) {
        SystemUser user = userRepo.findByEmail(auth.getName()).orElseThrow();
        String code = body.get("code");

        dev.samstevens.totp.code.CodeVerifier verifier = new dev.samstevens.totp.code.DefaultCodeVerifier(
                new dev.samstevens.totp.code.DefaultCodeGenerator(), 
                new dev.samstevens.totp.time.SystemTimeProvider()
        );
        
        if (verifier.isValidCode(user.getTwoFactorSecret(), code)) {
            user.setTwoFactorEnabled(true);
            userRepo.save(user);
            auditService.log(AuditAction.SYSTEM_CONFIG_CHANGE, "USER", user.getId().toString(), "MFA Enabled");
            return ResponseEntity.ok(Map.of("success", true));
        } else {
            return ResponseEntity.badRequest().body(Map.of("error", "Invalid MFA code"));
        }
    }

    @PostMapping("/mfa/disable")
    public ResponseEntity<?> disableMfa(Authentication auth) {
        SystemUser user = userRepo.findByEmail(auth.getName()).orElseThrow();
        user.setTwoFactorEnabled(false);
        user.setTwoFactorSecret(null);
        userRepo.save(user);
        auditService.log(AuditAction.SYSTEM_CONFIG_CHANGE, "USER", user.getId().toString(), "MFA Disabled");
        return ResponseEntity.ok(Map.of("success", true));
    }

    @PutMapping("/profile")
    public ResponseEntity<?> updateProfile(Authentication auth, @RequestBody Map<String, String> body) {
        SystemUser user = userRepo.findByEmail(auth.getName()).orElseThrow();

        if (body.containsKey("fullName")) user.setFullName(body.get("fullName"));
        if (body.containsKey("phone")) user.setPhone(body.get("phone"));
        if (body.containsKey("timezone")) user.setTimezone(body.get("timezone"));
        if (body.containsKey("language")) user.setLanguage(body.get("language"));

        userRepo.save(user);
        auditService.log(AuditAction.UPDATE_PROFILE, "USER", user.getId().toString(), "Profile details updated");
        
        return ResponseEntity.ok(Map.of("message", "Profile updated successfully"));
    }

    @PostMapping("/security/change-password")
    public ResponseEntity<?> changePassword(Authentication auth, @RequestBody Map<String, String> body) {
        SystemUser user = userRepo.findByEmail(auth.getName()).orElseThrow();

        String currentPw = body.get("currentPassword");
        String newPw = body.get("newPassword");

        if (!passwordEncoder.matches(currentPw, user.getPasswordHash())) {
            return ResponseEntity.status(401).body(Map.of("error", "Incorrect current password"));
        }

        if (newPw == null || newPw.length() < 12) {
            return ResponseEntity.badRequest().body(Map.of("error", "New password must be at least 12 characters"));
        }

        user.setPasswordHash(passwordEncoder.encode(newPw));
        user.setMustChangePassword(false);   // Clear forced-change flag once they set their own password
        userRepo.save(user);
        auditService.log(AuditAction.CHANGE_PASSWORD, "USER", user.getId().toString(), "Password changed");

        return ResponseEntity.ok(Map.of("message", "Password updated successfully"));
    }

    @GetMapping("/sessions")
    public ResponseEntity<?> getSessions(Authentication auth) {
        List<com.fastkesh.entity.UserSession> sessions = sessionRepo.findByUserEmailAndRevokedFalseOrderByLastActiveAtDesc(auth.getName());
        return ResponseEntity.ok(sessions);
    }

    @PostMapping("/sessions/{id}/revoke")
    public ResponseEntity<?> revokeSession(Authentication auth, @PathVariable UUID id) {
        com.fastkesh.entity.UserSession session = sessionRepo.findById(id).orElseThrow();
        if (!session.getUserEmail().equals(auth.getName())) {
            return ResponseEntity.status(403).build();
        }
        session.setRevoked(true);
        sessionRepo.save(session);
        return ResponseEntity.ok(Map.of("message", "Session revoked"));
    }
}
