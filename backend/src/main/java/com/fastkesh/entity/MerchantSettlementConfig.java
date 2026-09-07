package com.fastkesh.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

/** Where and how a merchant wants their balance settled on-chain. */
@Entity
@Table(name = "merchant_settlement_config")
@Getter
@Setter
@NoArgsConstructor
public class MerchantSettlementConfig {

    @Id
    @Column(name = "merchant_id")
    private UUID merchantId;

    @Column(name = "settlement_currency", nullable = false, length = 10)
    private String settlementCurrency = "USDT";

    @Column(name = "network", nullable = false, length = 20)
    private String network = "TRON";

    @Column(name = "payout_address", length = 64)
    private String payoutAddress;

    @Column(name = "min_payout_usd", nullable = false, precision = 19, scale = 6)
    private BigDecimal minPayoutUsd = new BigDecimal("10");

    @Column(name = "auto_payout_enabled", nullable = false)
    private boolean autoPayoutEnabled = false;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @PrePersist
    void onCreate() {
        LocalDateTime now = LocalDateTime.now();
        createdAt = now;
        updatedAt = now;
    }

    @PreUpdate
    void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
}
