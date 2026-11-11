package com.fastkesh.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

/**
 * Transaction — An atomic swap record.
 *
 * Lifecycle: INIT ASSIGNED VERIFIED COMPLETED
 *
 * A transaction represents one cross-border payment.
 * The "swap" occurs when the agent confirms local receipt,
 * triggering 5 immutable ledger entries in one heartbeat.
 */
@Entity
@Table(name = "transactions", indexes = {
    @Index(name = "idx_txn_created_at", columnList = "created_at"),
    @Index(name = "idx_txn_state", columnList = "state")
}, uniqueConstraints = {
    // A merchant's own reference: unique per merchant, not across merchants (V39).
    @UniqueConstraint(name = "ux_transactions_merchant_external", columnNames = {"merchant_id", "external_id"})
})
@Getter
@Setter
@NoArgsConstructor
public class Transaction {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "external_id", nullable = false, length = 255)
    private String externalId;

    @Column(name = "merchant_id", nullable = false)
    private UUID merchantId;

    @Column(name = "assigned_agent_id")
    private UUID assignedAgentId;

    @Column(name = "usd_amount", nullable = false, precision = 19, scale = 6)
    private BigDecimal usdAmount;

    @Column(name = "local_amount", precision = 19, scale = 6)
    private BigDecimal localAmount;

    @Column(name = "target_currency", nullable = false, length = 3)
    private String targetCurrency;

    @Column(name = "fx_rate", precision = 19, scale = 6)
    private BigDecimal fxRate;

    @Column(name = "spread", precision = 19, scale = 6)
    private BigDecimal spread;

    @Enumerated(EnumType.STRING)
    @Column(name = "state", nullable = false, length = 30)
    private TransactionState state = TransactionState.INIT;

    @Column(name = "provider", length = 50)
    private String provider;  // UPI, BKASH, ESEWA

    @Column(name = "provider_reference", length = 255)
    private String providerReference;

    @Column(name = "payment_page_token", unique = true, length = 255)
    private String paymentPageToken;

    @Column(name = "customer_trx_id", length = 255)
    private String customerTrxId;

    @Column(name = "is_sms_verified")
    private boolean isSmsVerified = false;

    @Column(name = "metadata", columnDefinition = "TEXT")
    private String metadata;

    @Column(name = "redirect_url", length = 500)
    private String redirectUrl;

    @Column(name = "callback_url", length = 500)
    private String callbackUrl;

    @Column(name = "expires_at")
    private LocalDateTime expiresAt;

    @Column(name = "completed_at")
    private LocalDateTime completedAt;

    @Column(name = "failure_reason", columnDefinition = "TEXT")
    private String failureReason;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    /**
     * Optimistic-lock version. A write from a stale copy (read before a racing
     * completer committed) fails instead of posting a second atomic swap.
     */
    @Version
    @Column(name = "version", nullable = false)
    private long version;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        updatedAt = LocalDateTime.now();
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }

    public BigDecimal getTargetAmount() { 
        return localAmount; 
    } // Alias for reporting
}

