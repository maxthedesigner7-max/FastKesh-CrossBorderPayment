package com.fastkesh.dto.response;

import com.fastkesh.entity.PayoutRequest;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/** API view of a crypto settlement request. */
public record PayoutView(
        String id,
        String merchantId,
        BigDecimal amountUsd,
        BigDecimal amountToken,
        String tokenCurrency,
        String network,
        String toAddress,
        String status,
        String txHash,
        int confirmations,
        String idempotencyKey,
        String approvedBy,
        String failureReason,
        LocalDateTime requestedAt,
        LocalDateTime approvedAt,
        LocalDateTime broadcastAt,
        LocalDateTime confirmedAt
) {
    public static PayoutView of(PayoutRequest p) {
        return new PayoutView(
                p.getId().toString(),
                p.getMerchantId().toString(),
                p.getAmountUsd(),
                p.getAmountToken(),
                "USDT",
                p.getNetwork(),
                p.getToAddress(),
                p.getStatus().name(),
                p.getTxHash(),
                p.getConfirmations(),
                p.getIdempotencyKey(),
                p.getApprovedBy(),
                p.getFailureReason(),
                p.getRequestedAt(),
                p.getApprovedAt(),
                p.getBroadcastAt(),
                p.getConfirmedAt());
    }
}
