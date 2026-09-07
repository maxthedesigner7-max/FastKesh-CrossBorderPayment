package com.fastkesh.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

/**
 * PayoutRequest — a merchant withdrawing their USD balance as USDT (TRC20).
 *
 * On creation the {@code amountUsd} is debited from the merchant's USD ledger
 * (a reserve). It is credited back on FAILED / REJECTED. On CONFIRMED the debit
 * stands — the value has left the platform on-chain.
 */
@Entity
@Table(name = "payout_requests", indexes = {
    @Index(name = "idx_pr_status", columnList = "status"),
    @Index(name = "idx_pr_merchant", columnList = "merchant_id")
})
@Getter
@Setter
@NoArgsConstructor
public class PayoutRequest {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "merchant_id", nullable = false)
    private UUID merchantId;

    @Column(name = "amount_usd", nullable = false, precision = 19, scale = 6)
    private BigDecimal amountUsd;

    @Column(name = "amount_token", nullable = false, precision = 19, scale = 6)
    private BigDecimal amountToken;

    @Column(name = "network", nullable = false, length = 20)
    private String network = "TRON";

    @Column(name = "to_address", nullable = false, length = 64)
    private String toAddress;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 20)
    private PayoutStatus status = PayoutStatus.REQUESTED;

    @Column(name = "tx_hash", length = 80)
    private String txHash;

    @Column(name = "confirmations", nullable = false)
    private int confirmations = 0;

    @Column(name = "idempotency_key", length = 80)
    private String idempotencyKey;

    @Column(name = "approved_by")
    private String approvedBy;

    @Column(name = "failure_reason", columnDefinition = "TEXT")
    private String failureReason;

    @Column(name = "requested_at", nullable = false)
    private LocalDateTime requestedAt;

    @Column(name = "approved_at")
    private LocalDateTime approvedAt;

    @Column(name = "broadcast_at")
    private LocalDateTime broadcastAt;

    @Column(name = "confirmed_at")
    private LocalDateTime confirmedAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @PrePersist
    void onCreate() {
        LocalDateTime now = LocalDateTime.now();
        if (requestedAt == null) requestedAt = now;
        createdAt = now;
        updatedAt = now;
    }

    @PreUpdate
    void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
}
