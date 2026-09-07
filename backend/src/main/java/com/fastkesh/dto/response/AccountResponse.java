package com.fastkesh.dto.response;

import com.fastkesh.entity.SystemUser;

import java.time.LocalDateTime;
import java.util.UUID;

/**
 * The signed-in user's account details, returned by {@code GET /api/auth/me}.
 * {@code phone} is normalized to "" (never null); role/timezone/language fall back
 * to their defaults.
 */
public record AccountResponse(
        UUID id,
        String email,
        String fullName,
        String phone,
        String role,
        String timezone,
        String language,
        boolean twoFactorEnabled,
        boolean isActive,
        boolean mustChangePassword,
        LocalDateTime lastLogin,
        LocalDateTime createdAt
) {
    public static AccountResponse from(SystemUser u) {
        return new AccountResponse(
                u.getId(),
                u.getEmail(),
                u.getFullName(),
                u.getPhone() != null ? u.getPhone() : "",
                u.getRole() != null ? u.getRole() : "SUPER_ADMIN",
                u.getTimezone() != null ? u.getTimezone() : "UTC",
                u.getLanguage() != null ? u.getLanguage() : "en",
                u.isTwoFactorEnabled(),
                u.isActive(),
                u.isMustChangePassword(),
                u.getLastLogin(),
                u.getCreatedAt()
        );
    }
}
