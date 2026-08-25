package com.fastkesh.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

/**
 * BankDeposit — An ingested bank statement record for reconciliation.
 *
 * When an agent tops up their float via bank transfer, they include
 * their unique_reference in the transfer description. We ingest the
 * bank statement and auto-match by reference + amount.
 */
@Entity
@Table(name = "bank_deposits")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class BankDeposit {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "agent_reference", length = 100)
    private String agentReference;

    @Column(name = "matched_agent_id")
    private UUID matchedAgentId;

    @Column(name = "amount", nullable = false, precision = 19, scale = 6)
    private BigDecimal amount;

    @Column(name = "currency", nullable = false, length = 3)
    private String currency;

    @Column(name = "bank_txn_id", nullable = false, unique = true, length = 255)
    private String bankTxnId;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 20)
    private DepositStatus status = DepositStatus.PENDING;

    @Column(name = "rejection_reason", columnDefinition = "TEXT")
    private String rejectionReason;

    @Column(name = "processed_at")
    private LocalDateTime processedAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
    }
}

