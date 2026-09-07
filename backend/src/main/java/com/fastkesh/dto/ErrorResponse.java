package com.fastkesh.dto;

import org.springframework.http.HttpStatus;

import java.time.LocalDateTime;
import java.util.List;

/**
 * ErrorResponse — the single JSON shape every error returned by the API uses.
 *
 * <pre>
 * { "timestamp": "...", "status": 404, "error": "Not Found",
 *   "message": "...", "path": "/api/...", "details": ["field: reason", ...] }
 * </pre>
 *
 * {@code details} is only present for validation failures (null fields are
 * dropped from the JSON by the global {@code non_null} inclusion setting).
 * Mirrors the fields of Spring's default error attributes so clients see one
 * consistent contract whether the error came from {@code GlobalExceptionHandler}
 * or from the security/servlet layer.
 */
public record ErrorResponse(
        LocalDateTime timestamp,
        int status,
        String error,
        String message,
        String path,
        List<String> details
) {
    public static ErrorResponse of(int status, String error, String message, String path) {
        return new ErrorResponse(LocalDateTime.now(), status, error, message, path, null);
    }

    public static ErrorResponse of(HttpStatus status, String message, String path) {
        return of(status.value(), status.getReasonPhrase(), message, path);
    }

    public static ErrorResponse of(HttpStatus status, String message, String path, List<String> details) {
        return new ErrorResponse(LocalDateTime.now(), status.value(), status.getReasonPhrase(), message, path, details);
    }
}
