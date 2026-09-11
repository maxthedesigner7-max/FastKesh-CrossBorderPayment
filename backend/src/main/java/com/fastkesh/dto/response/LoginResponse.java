package com.fastkesh.dto.response;

import com.fastkesh.entity.SystemUser;

import java.util.UUID;

/**
 * Successful login payload:
 * {@code { "token": "...", "sessionId": "...", "user": { "email", "fullName", "role", "mustChangePassword" } }}
 */
public record LoginResponse(String token, UUID sessionId, UserSummary user) {

    public record UserSummary(String email, String fullName, String role, boolean mustChangePassword) {
        public static UserSummary from(SystemUser u) {
            return new UserSummary(u.getEmail(), u.getFullName(), u.getRole() != null ? u.getRole() : "ADMIN",
                    u.isMustChangePassword());
        }
    }

    public static LoginResponse of(String token, UUID sessionId, SystemUser user) {
        return new LoginResponse(token, sessionId, UserSummary.from(user));
    }
}
