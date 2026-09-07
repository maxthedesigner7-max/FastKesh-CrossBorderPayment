package com.fastkesh.controller.admin;

import com.fastkesh.dto.response.CredentialResetResponse;
import com.fastkesh.dto.response.UserView;
import com.fastkesh.entity.SystemUser;
import com.fastkesh.repository.SystemUserRepository;
import com.fastkesh.service.AuditService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.security.SecureRandom;
import java.util.Base64;
import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;
import java.util.Set;
import java.util.UUID;

/**
 * AdminUserController — Team &amp; Roles: list and manage portal/staff accounts.
 *
 * <p>The {@code /api/admin/**} URL rule already restricts this to ADMIN /
 * SUPER_ADMIN. On top of that, this controller enforces that only a SUPER_ADMIN
 * may grant or revoke the SUPER_ADMIN role, and that an admin cannot lock
 * themselves (or the last SUPER_ADMIN) out.
 */
@RestController
@RequestMapping("/api/admin/users")
@RequiredArgsConstructor
public class AdminUserController {

    private static final Set<String> ASSIGNABLE_ROLES = Set.of("SUPER_ADMIN", "ADMIN", "MERCHANT", "AGENT");

    private final SystemUserRepository userRepo;
    private final PasswordEncoder passwordEncoder;
    private final AuditService auditService;

    @GetMapping
    public List<UserView> list() {
        return userRepo.findAll().stream().map(UserView::from).toList();
    }

    @PutMapping("/{id}")
    public ResponseEntity<UserView> update(@PathVariable UUID id, @RequestBody Map<String, Object> body) {
        SystemUser caller = currentUser();
        SystemUser u = userRepo.findById(id)
                .orElseThrow(() -> new NoSuchElementException("User not found"));
        boolean self = u.getId().equals(caller.getId());
        boolean callerIsSuperAdmin = "SUPER_ADMIN".equals(caller.getRole());

        if (body.get("fullName") != null) {
            u.setFullName(String.valueOf(body.get("fullName")));
        }

        if (body.get("role") != null) {
            String newRole = String.valueOf(body.get("role"));
            if (!ASSIGNABLE_ROLES.contains(newRole)) {
                throw new IllegalArgumentException("Unknown role: " + newRole);
            }
            boolean touchesSuperAdmin = "SUPER_ADMIN".equals(newRole) || "SUPER_ADMIN".equals(u.getRole());
            if (touchesSuperAdmin && !callerIsSuperAdmin) {
                throw new AccessDeniedException("Only a SUPER_ADMIN can grant or revoke the SUPER_ADMIN role.");
            }
            if (self && !newRole.equals(u.getRole())) {
                throw new AccessDeniedException("You cannot change your own role.");
            }
            u.setRole(newRole);
        }

        if (body.get("active") != null) {
            boolean active = Boolean.parseBoolean(String.valueOf(body.get("active")));
            if (!active && self) {
                throw new AccessDeniedException("You cannot deactivate your own account.");
            }
            if (!active && "SUPER_ADMIN".equals(u.getRole()) && activeSuperAdminCount() <= 1) {
                throw new IllegalStateException("Cannot deactivate the last active SUPER_ADMIN.");
            }
            u.setActive(active);
        }

        SystemUser saved = userRepo.save(u);
        auditService.log("ADMIN_USER_UPDATED", "SystemUser", saved.getId().toString(),
                "role=" + saved.getRole() + " active=" + saved.isActive());
        return ResponseEntity.ok(UserView.from(saved));
    }

    @PostMapping("/{id}/reset-password")
    public ResponseEntity<CredentialResetResponse> resetPassword(@PathVariable UUID id) {
        SystemUser u = userRepo.findById(id)
                .orElseThrow(() -> new NoSuchElementException("User not found"));
        byte[] bytes = new byte[24];
        new SecureRandom().nextBytes(bytes);
        String temp = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        u.setPasswordHash(passwordEncoder.encode(temp));
        u.setMustChangePassword(true);
        userRepo.save(u);
        auditService.log("ADMIN_USER_PASSWORD_RESET", "SystemUser", u.getId().toString(), "temporary password issued");
        return ResponseEntity.ok(CredentialResetResponse.of(temp));
    }

    private long activeSuperAdminCount() {
        return userRepo.findAll().stream()
                .filter(x -> "SUPER_ADMIN".equals(x.getRole()) && x.isActive())
                .count();
    }

    private SystemUser currentUser() {
        var auth = SecurityContextHolder.getContext().getAuthentication();
        String email = auth != null ? auth.getName() : null;
        if (email == null) {
            throw new AccessDeniedException("No authenticated user");
        }
        return userRepo.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new AccessDeniedException("Unknown caller"));
    }
}
