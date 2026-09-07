package com.fastkesh.dto.response;

import com.fastkesh.entity.SystemUser;

import java.time.LocalDateTime;
import java.util.UUID;

/**
 * Editable profile view returned by {@code GET /api/user/profile}. A narrower
 * projection than {@link AccountResponse} (no isActive / createdAt).
 */
public record ProfileResponse(
        UUID id,
        String email,
        String fullName,
        String phone,
        String role,
        String timezone,
        String language,
        boolean twoFactorEnabled,
        boolean mustChangePassword,
        LocalDateTime lastLogin
) {
    public static ProfileResponse from(SystemUser u) {
        return new ProfileResponse(
                u.getId(),
                u.getEmail(),
                u.getFullName(),
                u.getPhone() != null ? u.getPhone() : "",
                u.getRole(),
                u.getTimezone(),
                u.getLanguage(),
                u.isTwoFactorEnabled(),
                u.isMustChangePassword(),
                u.getLastLogin()
        );
    }
}
