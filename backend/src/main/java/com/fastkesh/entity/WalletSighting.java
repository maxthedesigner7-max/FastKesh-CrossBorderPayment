package com.fastkesh.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

/**
 * WalletSighting — one inbound payment event, matched to a transaction or not.
 *
 * Written the instant an event is seen (agent SMS forwarder today; the official
 * bKash / Nagad / Rocket callbacks later) so a payment sighted before the
 * customer confirms is never dropped. The {@code MatchingEngine} reconciles
 * these against open transactions.
 */
@Entity
@Table(name = "wallet_sightings", indexes = {
    @Index(name = "idx_ws_status", columnList = "status"),
    @Index(name = "idx_ws_agent", columnList = "agent_id"),
    @Index(name = "idx_ws_amount", columnList = "amount")
})
@Getter
@Setter
@NoArgsConstructor
public class WalletSighting {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    /** SMS | BKASH_API | NAGAD_API | ROCKET_API | MANUAL */
    @Column(name = "source", nullable = false, length = 20)
    private String source;

    /** BKASH | NAGAD | ROCKET */
    @Column(name = "provider", nullable = false, length = 20)
    private String provider;

    /** The agent/device that reported this event; null on the official-API rail. */
    @Column(name = "agent_id")
    private UUID agentId;

    /** Destination number/account the money landed in, where known. */
    @Column(name = "wallet_identifier", length = 64)
    private String walletIdentifier;

    /** Payer number, where the event carries it. */
    @Column(name = "sender", length = 64)
    private String sender;

    @Column(name = "trx_id", nullable = false, length = 64)
    private String trxId;

    /** The provider's echo of our merchantInvoiceNumber (== FastKesh externalId), on the official-API rail. */
    @Column(name = "reference", length = 128)
    private String reference;

    @Column(name = "amount", nullable = false, precision = 19, scale = 6)
    private BigDecimal amount;

    @Column(name = "currency", nullable = false, length = 3)
    private String currency = "BDT";

    @Column(name = "raw_message", columnDefinition = "TEXT")
    private String rawMessage;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 20)
    private SightingStatus status = SightingStatus.UNMATCHED;

    @Column(name = "matched_transaction_id")
    private UUID matchedTransactionId;

    @Column(name = "sighted_at", nullable = false)
    private LocalDateTime sightedAt;

    @Column(name = "matched_at")
    private LocalDateTime matchedAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    void onCreate() {
        LocalDateTime now = LocalDateTime.now();
        if (sightedAt == null) sightedAt = now;
        createdAt = now;
    }
}
