package com.fastkesh.dto.response;

import com.fastkesh.entity.SystemUser;

import java.time.LocalDateTime;
import java.util.UUID;

/** A portal / staff account as shown in the admin Team & Roles page. */
public record UserView(
        UUID id,
        String email,
        String fullName,
        String role,
        boolean active,
        boolean mustChangePassword,
        boolean twoFactorEnabled,
        LocalDateTime lastLogin,
        LocalDateTime createdAt
) {
    public static UserView from(SystemUser u) {
        return new UserView(
                u.getId(), u.getEmail(), u.getFullName(), u.getRole(),
                u.isActive(), u.isMustChangePassword(), u.isTwoFactorEnabled(),
                u.getLastLogin(), u.getCreatedAt());
    }
}
