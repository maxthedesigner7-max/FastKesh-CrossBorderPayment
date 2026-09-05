package com.fastkesh.dto.webhook;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fastkesh.entity.Transaction;

import java.math.BigDecimal;

/**
 * The JSON body of a payment webhook. Serialised with Jackson (not string
 * concatenation) so metadata containing quotes / backslashes / newlines is safe.
 *
 * <p>{@code event} is one of {@code payment.succeeded}, {@code payment.failed},
 * {@code payment.pending}. The signature header is
 * {@code sha256(timestamp + "." + body, webhookSecret)} — unchanged.
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record PaymentEventPayload(
        String event,
        String status,
        String paymentId,
        String externalId,
        BigDecimal amount,          // settlement (USD)
        String currency,            // always "USD"
        BigDecimal localAmount,     // what the customer pays, in targetCurrency
        String targetCurrency,
        BigDecimal fxRate,
        String provider,            // BKASH | NAGAD | ROCKET, once known
        String providerReference,
        String customerTrxId,
        String agentId,
        String failureReason,       // set only on payment.failed
        String metadata,
        long timestamp
) {

    public static PaymentEventPayload from(Transaction t, String event, long timestamp) {
        String status = switch (event) {
            case "payment.succeeded" -> "succeeded";
            case "payment.failed" -> "failed";
            case "payment.pending" -> "pending";
            default -> event;
        };
        return new PaymentEventPayload(
                event,
                status,
                t.getId().toString(),
                t.getExternalId(),
                t.getUsdAmount(),
                "USD",
                t.getLocalAmount(),
                t.getTargetCurrency(),
                t.getFxRate(),
                t.getProvider(),
                t.getProviderReference(),
                t.getCustomerTrxId(),
                t.getAssignedAgentId() != null ? t.getAssignedAgentId().toString() : null,
                "payment.failed".equals(event) ? t.getFailureReason() : null,
                t.getMetadata(),
                timestamp
        );
    }
}
