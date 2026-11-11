package com.fastkesh.controller.admin;

import com.fastkesh.dto.response.CredentialResetResponse;
import com.fastkesh.dto.response.UserView;
import com.fastkesh.entity.SystemUser;
import com.fastkesh.repository.SystemUserRepository;
import com.fastkesh.repository.UserSessionRepository;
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
 * SUPER_ADMIN. On top of that:
 * <ul>
 *   <li>Administrator accounts (ADMIN, SUPER_ADMIN) are managed by a SUPER_ADMIN
 *       only. An ADMIN manages merchant and agent logins — it cannot reset a
 *       staff password (and so take that account over), deactivate a staff
 *       account, or rename one.</li>
 *   <li>Only a SUPER_ADMIN changes roles, so an ADMIN cannot grant itself (or a
 *       login it controls) more privilege.</li>
 *   <li>Nobody changes their own role, deactivates themselves, or resets their
 *       own password here (Change password does that), and the last active
 *       SUPER_ADMIN cannot be deactivated.</li>
 *   <li>Deactivating an account or resetting its password ends its live sessions.</li>
 * </ul>
 */
@RestController
@RequestMapping("/api/admin/users")
@RequiredArgsConstructor
public class AdminUserController {

    private static final Set<String> ASSIGNABLE_ROLES = Set.of("SUPER_ADMIN", "ADMIN", "MERCHANT", "AGENT");
    private static final Set<String> STAFF_ROLES = Set.of("SUPER_ADMIN", "ADMIN");

    private final SystemUserRepository userRepo;
    private final UserSessionRepository sessionRepo;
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
        if (!self) {
            requireMayManage(caller, u);
        }

        if (body.get("fullName") != null) {
            u.setFullName(String.valueOf(body.get("fullName")));
        }

        if (body.get("role") != null) {
            String newRole = String.valueOf(body.get("role"));
            if (!ASSIGNABLE_ROLES.contains(newRole)) {
                throw new IllegalArgumentException("Unknown role: " + newRole);
            }
            if (!newRole.equals(u.getRole())) {
                if (self) {
                    throw new AccessDeniedException("You cannot change your own role.");
                }
                if (!isSuperAdmin(caller)) {
                    throw new AccessDeniedException("Only a SUPER_ADMIN can change roles.");
                }
                u.setRole(newRole);
            }
        }

        boolean deactivated = false;
        if (body.get("active") != null) {
            boolean active = Boolean.parseBoolean(String.valueOf(body.get("active")));
            if (!active && self) {
                throw new AccessDeniedException("You cannot deactivate your own account.");
            }
            if (!active && "SUPER_ADMIN".equals(u.getRole()) && u.isActive() && activeSuperAdminCount() <= 1) {
                throw new IllegalStateException("Cannot deactivate the last active SUPER_ADMIN.");
            }
            deactivated = u.isActive() && !active;
            u.setActive(active);
        }

        SystemUser saved = userRepo.save(u);
        if (deactivated) {
            // The request filter also refuses inactive accounts; revoking makes the
            // sign-out visible in the account's session list as well.
            sessionRepo.revokeAllForUser(saved.getEmail());
        }
        auditService.log("ADMIN_USER_UPDATED", "SystemUser", saved.getId().toString(),
                "role=" + saved.getRole() + " active=" + saved.isActive());
        return ResponseEntity.ok(UserView.from(saved));
    }

    @PostMapping("/{id}/reset-password")
    public ResponseEntity<CredentialResetResponse> resetPassword(@PathVariable UUID id) {
        SystemUser caller = currentUser();
        SystemUser u = userRepo.findById(id)
                .orElseThrow(() -> new NoSuchElementException("User not found"));
        if (u.getId().equals(caller.getId())) {
            throw new AccessDeniedException("Use Change password to change your own password.");
        }
        // The temporary password comes back to the caller, so resetting is taking
        // the account over: only for accounts the caller may manage.
        requireMayManage(caller, u);

        byte[] bytes = new byte[24];
        new SecureRandom().nextBytes(bytes);
        String temp = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        u.setPasswordHash(passwordEncoder.encode(temp));
        u.setMustChangePassword(true);
        userRepo.save(u);
        sessionRepo.revokeAllForUser(u.getEmail());
        auditService.log("ADMIN_USER_PASSWORD_RESET", "SystemUser", u.getId().toString(), "temporary password issued");
        return ResponseEntity.ok(CredentialResetResponse.of(temp));
    }

    /** A SUPER_ADMIN manages anyone; an ADMIN only non-staff (merchant / agent) logins. */
    private static void requireMayManage(SystemUser caller, SystemUser target) {
        if (isSuperAdmin(caller)) return;
        if (target.getRole() == null || STAFF_ROLES.contains(target.getRole())) {
            throw new AccessDeniedException("Only a SUPER_ADMIN can manage administrator accounts.");
        }
    }

    private static boolean isSuperAdmin(SystemUser u) {
        return "SUPER_ADMIN".equals(u.getRole());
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
