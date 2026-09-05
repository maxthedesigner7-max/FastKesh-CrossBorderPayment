package com.fastkesh.dto.webhook;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fastkesh.entity.PayoutRequest;

import java.math.BigDecimal;

/**
 * Webhook body for a crypto settlement. {@code event} is {@code payout.completed}
 * or {@code payout.failed}. Signed the same way as payment events.
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record PayoutEventPayload(
        String event,
        String status,          // completed | failed
        String payoutId,
        String idempotencyKey,
        BigDecimal amountUsd,
        BigDecimal amountToken,
        String tokenCurrency,   // "USDT"
        String network,         // "TRON"
        String toAddress,
        String txHash,
        Integer confirmations,
        String failureReason,
        long timestamp
) {
    public static PayoutEventPayload from(PayoutRequest p, String event, long ts) {
        String status = "payout.completed".equals(event) ? "completed" : "failed";
        return new PayoutEventPayload(
                event, status,
                p.getId().toString(),
                p.getIdempotencyKey(),
                p.getAmountUsd(),
                p.getAmountToken(),
                "USDT",
                p.getNetwork(),
                p.getToAddress(),
                p.getTxHash(),
                p.getConfirmations() > 0 ? p.getConfirmations() : null,
                "payout.failed".equals(event) ? p.getFailureReason() : null,
                ts);
    }
}
