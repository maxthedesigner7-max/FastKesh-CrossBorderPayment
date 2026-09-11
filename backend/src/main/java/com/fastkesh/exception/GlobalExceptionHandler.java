package com.fastkesh.exception;

import com.fastkesh.dto.ErrorResponse;
import jakarta.persistence.EntityNotFoundException;
import jakarta.servlet.http.HttpServletRequest;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.async.AsyncRequestTimeoutException;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.servlet.resource.NoResourceFoundException;

import java.util.List;
import java.util.NoSuchElementException;

/**
 * GlobalExceptionHandler — centralized error management for the FastKesh API.
 *
 * Every handler returns the same {@link ErrorResponse} shape so clients have one
 * error contract to parse. This removes the need for repetitive null checks and
 * manual error responses in controllers.
 */
@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    private static ResponseEntity<ErrorResponse> body(HttpStatus status, String message, HttpServletRequest req) {
        return ResponseEntity.status(status).body(ErrorResponse.of(status, message, req.getRequestURI()));
    }

    @ExceptionHandler({
            NoSuchElementException.class,
            EntityNotFoundException.class,                       // jakarta.persistence
            com.fastkesh.exception.EntityNotFoundException.class // domain — previously fell through to a 500
    })
    public ResponseEntity<ErrorResponse> handleNotFound(RuntimeException ex, HttpServletRequest req) {
        String msg = ex.getMessage() != null ? ex.getMessage() : "The requested resource could not be found.";
        return body(HttpStatus.NOT_FOUND, msg, req);
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<ErrorResponse> handleBadRequest(IllegalArgumentException ex, HttpServletRequest req) {
        return body(HttpStatus.BAD_REQUEST, ex.getMessage(), req);
    }

    @ExceptionHandler(IllegalStateException.class)
    public ResponseEntity<ErrorResponse> handleConflict(IllegalStateException ex, HttpServletRequest req) {
        return body(HttpStatus.CONFLICT, ex.getMessage(), req);
    }

    @ExceptionHandler({BadCredentialsException.class, UsernameNotFoundException.class, AuthenticationException.class})
    public ResponseEntity<ErrorResponse> handleAuthFailure(Exception ex, HttpServletRequest req) {
        // Never echo the underlying reason (e.g. "User not found") — always the same generic 401.
        return body(HttpStatus.UNAUTHORIZED, "Invalid credentials", req);
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ErrorResponse> handleValidationErrors(MethodArgumentNotValidException ex, HttpServletRequest req) {
        List<String> errors = ex.getBindingResult().getFieldErrors().stream()
                .map(e -> e.getField() + ": " + e.getDefaultMessage())
                .toList();
        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(ErrorResponse.of(HttpStatus.BAD_REQUEST, "Please correct the highlighted fields", req.getRequestURI(), errors));
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<ErrorResponse> handleDatabaseConflict(DataIntegrityViolationException ex, HttpServletRequest req) {
        String msg = "A database conflict occurred. This might be due to a duplicate record.";
        Throwable rootCause = ex.getRootCause();
        if (rootCause != null && rootCause.getMessage() != null && rootCause.getMessage().contains("duplicate key")) {
            msg = "Duplicate entry detected. This record already exists in the system.";
        }
        return body(HttpStatus.CONFLICT, msg, req);
    }

    /** A write lost a race against a concurrent update of the same row (e.g. a payment completed meanwhile). */
    @ExceptionHandler(OptimisticLockingFailureException.class)
    public ResponseEntity<ErrorResponse> handleStaleWrite(OptimisticLockingFailureException ex, HttpServletRequest req) {
        log.info("[Conflict] stale write on {} {}: {}", req.getMethod(), req.getRequestURI(), ex.getMessage());
        return body(HttpStatus.CONFLICT, "This record was changed by another request. Refresh and try again.", req);
    }

    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<ErrorResponse> handleAccessDenied(AccessDeniedException ex, HttpServletRequest req) {
        // Surface a message we set on purpose (e.g. "account suspended", portal
        // mismatch); fall back to the generic text for Spring's own "Access Denied".
        String msg = ex.getMessage();
        if (msg == null || msg.isBlank() || msg.equalsIgnoreCase("Access Denied")) {
            msg = "You do not have permission to perform this action.";
        }
        return body(HttpStatus.FORBIDDEN, msg, req);
    }

    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ResponseEntity<ErrorResponse> handleTypeMismatch(MethodArgumentTypeMismatchException ex, HttpServletRequest req) {
        return body(HttpStatus.BAD_REQUEST,
                String.format("Invalid value '%s' for parameter '%s'", ex.getValue(), ex.getName()), req);
    }

    @ExceptionHandler(MissingServletRequestParameterException.class)
    public ResponseEntity<ErrorResponse> handleMissingParam(MissingServletRequestParameterException ex, HttpServletRequest req) {
        return body(HttpStatus.BAD_REQUEST, "Required parameter missing: " + ex.getParameterName(), req);
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ErrorResponse> handleUnreadableBody(HttpMessageNotReadableException ex, HttpServletRequest req) {
        return body(HttpStatus.BAD_REQUEST, "Malformed or unreadable request body.", req);
    }

    @ExceptionHandler(AsyncRequestTimeoutException.class)
    public ResponseEntity<ErrorResponse> handleTimeout(AsyncRequestTimeoutException ex, HttpServletRequest req) {
        log.warn("[Timeout] Async request timed out: {}", ex.getMessage());
        return body(HttpStatus.SERVICE_UNAVAILABLE, "The request timed out. Please try again.", req);
    }

    /**
     * Requests to URLs that match no controller or static resource. Logged at DEBUG
     * so a mistyped URL does not pollute logs.
     */
    @ExceptionHandler(NoResourceFoundException.class)
    public ResponseEntity<ErrorResponse> handleNoResource(NoResourceFoundException ex, HttpServletRequest req) {
        log.debug("[404] No route for {} {}", ex.getHttpMethod(), ex.getResourcePath());
        return body(HttpStatus.NOT_FOUND, "The requested endpoint does not exist: " + ex.getResourcePath(), req);
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ErrorResponse> handleGenericError(Exception ex, HttpServletRequest req) {
        log.error("Unhandled exception on {} {}", req.getMethod(), req.getRequestURI(), ex);
        return body(HttpStatus.INTERNAL_SERVER_ERROR, "An unexpected error occurred in the settlement engine.", req);
    }
}
