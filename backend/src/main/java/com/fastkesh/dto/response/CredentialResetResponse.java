package com.fastkesh.dto.response;

/**
 * Result of an admin-triggered credential reset. The temporary password is
 * returned exactly once, in this response, and must be relayed out-of-band.
 */
public record CredentialResetResponse(String message, String tempPassword) {

    public static CredentialResetResponse of(String tempPassword) {
        return new CredentialResetResponse("Temporary password issued — relay it securely.", tempPassword);
    }
}
