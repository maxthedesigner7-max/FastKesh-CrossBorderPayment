package com.fastkesh.controller.publicapi;

import com.fastkesh.entity.Transaction;
import com.fastkesh.entity.TransactionState;
import com.fastkesh.exception.EntityNotFoundException;
import com.fastkesh.repository.TransactionRepository;
import com.fastkesh.service.TransactionOrchestrator;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * PaymentController — The public-facing Merchant API (v1).
 *
 * Refactored for structural excellence:
 * - Uses GlobalExceptionHandler for errors.
 * - Leverages Spring Security for auth.
 * - Clean DTO-based requests.
 */
@RestController
@RequestMapping("/api/v1/payments")
public class PaymentController {

    private final TransactionOrchestrator orchestrator;
    private final com.fastkesh.service.RiskService riskService;
    private final TransactionRepository txnRepo;

    public PaymentController(TransactionOrchestrator orchestrator,
                             com.fastkesh.service.RiskService riskService,
                             TransactionRepository txnRepo) {
        this.orchestrator = orchestrator;
        this.riskService = riskService;
        this.txnRepo = txnRepo;
    }

    private static String eventType(TransactionState s) {
        return switch (s) {
            case COMPLETED -> "payment.succeeded";
            case EXPIRED -> "payment.failed";
            case PENDING_MATCH -> "payment.pending";
            case DISPUTED -> "payment.disputed";
            case REFUNDED -> "payment.refunded";
            default -> "payment." + s.name().toLowerCase();
        };
    }

    private static java.util.Map<String, Object> view(Transaction t) {
        java.util.Map<String, Object> m = new java.util.HashMap<>();
        m.put("paymentId", t.getId());
        m.put("externalId", t.getExternalId());
        m.put("state", t.getState());
        m.put("event", eventType(t.getState()));
        m.put("usdAmount", t.getUsdAmount());
        m.put("localAmount", t.getLocalAmount());
        m.put("targetCurrency", t.getTargetCurrency());
        m.put("fxRate", t.getFxRate());
        m.put("provider", t.getProvider());
        m.put("providerReference", t.getProviderReference());
        m.put("customerTrxId", t.getCustomerTrxId());
        m.put("failureReason", t.getFailureReason());
        m.put("createdAt", t.getCreatedAt());
        m.put("updatedAt", t.getUpdatedAt());
        m.put("completedAt", t.getCompletedAt());
        return m;
    }

    @PostMapping({"", "/{targetCurrency}"})
    public ResponseEntity<?> createPayment(@Valid @RequestBody CreatePaymentRequest req,
                                           @PathVariable(required = false) String targetCurrency,
                                           HttpServletRequest httpRequest) {
        // Use path variable if present, otherwise body
        String effectiveCurrency = targetCurrency != null ? targetCurrency : req.targetCurrency();
        
        // merchantId is guaranteed to be present by SecurityConfig + ApiKeyAuthFilter
        UUID merchantId = UUID.fromString((String) httpRequest.getAttribute("merchantId"));

        Transaction txn = orchestrator.initiateTransaction(
                req.externalId(),
                merchantId,
                req.amount(),
                effectiveCurrency,
                req.metadata(),
                req.redirectUrl(),
                req.callbackUrl()
        );

        // Analyze risk in background or sync
        riskService.analyzeTransaction(txn);

        java.util.Map<String, Object> responseBody = new java.util.HashMap<>();
        responseBody.put("paymentId", txn.getId());
        responseBody.put("externalId", txn.getExternalId());
        responseBody.put("state", txn.getState());
        responseBody.put("usdAmount", txn.getUsdAmount());
        responseBody.put("localAmount", txn.getLocalAmount());
        responseBody.put("targetCurrency", txn.getTargetCurrency());
        responseBody.put("fxRate", txn.getFxRate());
        responseBody.put("paymentPageUrl", orchestrator.getPaymentPageUrl(txn));
        responseBody.put("metadata", txn.getMetadata());
        responseBody.put("expiresAt", txn.getExpiresAt());

        return ResponseEntity.status(HttpStatus.CREATED).body(responseBody);
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getPayment(@PathVariable UUID id, HttpServletRequest httpRequest) {
        String merchantIdStr = (String) httpRequest.getAttribute("merchantId");

        Transaction txn = orchestrator.getTransaction(id);

        // Security check: Merchant can only see their own data
        if (!txn.getMerchantId().toString().equals(merchantIdStr)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }
        return ResponseEntity.ok(view(txn));
    }

    /** Look a payment up by the merchant's own id — for reconciliation after a missed webhook. */
    @GetMapping("/by-external/{externalId}")
    public ResponseEntity<?> getByExternalId(@PathVariable String externalId, HttpServletRequest httpRequest) {
        String merchantIdStr = (String) httpRequest.getAttribute("merchantId");
        Transaction txn = txnRepo.findByExternalId(externalId)
                .orElseThrow(() -> new EntityNotFoundException("No payment with externalId " + externalId));
        if (!txn.getMerchantId().toString().equals(merchantIdStr)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }
        return ResponseEntity.ok(view(txn));
    }

    /**
     * Poll fallback for webhooks: every payment whose state changed since {@code since}
     * (ISO-8601, default: last 24h), oldest first, capped at 100. Page by passing the
     * response's {@code nextSince} back in.
     */
    @GetMapping("/events")
    public ResponseEntity<?> events(@RequestParam(required = false) String since, HttpServletRequest httpRequest) {
        UUID merchantId = UUID.fromString((String) httpRequest.getAttribute("merchantId"));
        LocalDateTime cursor;
        try {
            cursor = since != null ? LocalDateTime.parse(since) : LocalDateTime.now().minusDays(1);
        } catch (java.time.format.DateTimeParseException e) {
            return ResponseEntity.badRequest().body(Map.of("error", "since must be ISO-8601, e.g. 2026-09-06T00:00:00"));
        }

        List<Transaction> rows = txnRepo.findTop100ByMerchantIdAndUpdatedAtAfterOrderByUpdatedAtAsc(merchantId, cursor);
        List<Map<String, Object>> events = new ArrayList<>();
        for (Transaction t : rows) events.add(view(t));

        LocalDateTime next = rows.isEmpty() ? cursor : rows.get(rows.size() - 1).getUpdatedAt();
        return ResponseEntity.ok(Map.of("events", events, "nextSince", next.toString(), "hasMore", rows.size() == 100));
    }

    public record CreatePaymentRequest(
            @NotBlank(message = "externalId is required")
            @Size(max = 128, message = "externalId must not exceed 128 characters")
            @Pattern(regexp = "^[a-zA-Z0-9_\\-]+$", message = "externalId must contain only alphanumeric characters, hyphens, and underscores")
            String externalId,

            @NotNull(message = "amount is required")
            @DecimalMin(value = "0.01", message = "amount must be at least 0.01")
            BigDecimal amount,

            @NotBlank(message = "targetCurrency is required")
            @Size(min = 3, max = 3, message = "targetCurrency must be a 3-letter ISO currency code")
            @Pattern(regexp = "^[A-Z]{3}$", message = "targetCurrency must be uppercase ISO-4217 format")
            String targetCurrency,

            @Size(max = 500, message = "metadata must not exceed 500 characters")
            String metadata,

            @Size(max = 2048, message = "redirectUrl must not exceed 2048 characters")
            String redirectUrl,

            @Size(max = 2048, message = "callbackUrl must not exceed 2048 characters")
            String callbackUrl
    ) {}
}
