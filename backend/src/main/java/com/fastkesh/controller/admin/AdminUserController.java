package com.fastkesh.controller.admin;

import com.fastkesh.dto.response.MessageResponse;
import com.fastkesh.dto.response.UserView;
import com.fastkesh.entity.SystemUser;
import com.fastkesh.repository.SystemUserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.security.SecureRandom;
import java.util.Base64;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * AdminUserController — Team & Roles: list and manage portal/staff accounts.
 * SUPER_ADMIN only.
 */
@RestController
@RequestMapping("/api/admin/users")
@RequiredArgsConstructor
public class AdminUserController {

    private final SystemUserRepository userRepo;
    private final PasswordEncoder passwordEncoder;

    @GetMapping
    public List<UserView> list() {
        return userRepo.findAll().stream().map(UserView::from).toList();
    }

    @PutMapping("/{id}")
    public ResponseEntity<UserView> update(@PathVariable UUID id, @RequestBody Map<String, Object> body) {
        SystemUser u = userRepo.findById(id).orElseThrow();
        if (body.get("fullName") != null) u.setFullName(String.valueOf(body.get("fullName")));
        if (body.get("role") != null) u.setRole(String.valueOf(body.get("role")));
        if (body.get("active") != null) u.setActive(Boolean.parseBoolean(String.valueOf(body.get("active"))));
        return ResponseEntity.ok(UserView.from(userRepo.save(u)));
    }

    @PostMapping("/{id}/reset-password")
    public ResponseEntity<?> resetPassword(@PathVariable UUID id) {
        SystemUser u = userRepo.findById(id).orElseThrow();
        byte[] bytes = new byte[24];
        new SecureRandom().nextBytes(bytes);
        String temp = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        u.setPasswordHash(passwordEncoder.encode(temp));
        u.setMustChangePassword(true);
        userRepo.save(u);
        return ResponseEntity.ok(Map.of(
                "message", "Temporary password issued — relay it securely.",
                "tempPassword", temp));
    }

    @PostMapping("/{id}/deactivate")
    public ResponseEntity<MessageResponse> deactivate(@PathVariable UUID id) {
        SystemUser u = userRepo.findById(id).orElseThrow();
        u.setActive(false);
        userRepo.save(u);
        return ResponseEntity.ok(MessageResponse.of("Account deactivated"));
    }
}
