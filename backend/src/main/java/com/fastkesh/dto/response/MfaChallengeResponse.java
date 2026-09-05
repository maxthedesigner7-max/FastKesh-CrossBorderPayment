package com.fastkesh.dto.response;

/**
 * Returned with HTTP 202 when a login presented valid credentials but still
 * needs a TOTP code: {@code { "requiresMfa": true, "message": "MFA code required" }}.
 */
public record MfaChallengeResponse(boolean requiresMfa, String message) {
    public static MfaChallengeResponse required() {
        return new MfaChallengeResponse(true, "MFA code required");
    }
}
