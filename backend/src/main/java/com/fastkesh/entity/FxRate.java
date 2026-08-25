package com.fastkesh.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

/**
 * FxRate — Dynamic pricing per currency.
 *
 * Local Amount = USD Amount × (base_rate + spread)
 * The spread is the platform's profit per transaction.
 */
@Entity
@Table(name = "fx_rates")
public class FxRate {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "currency", nullable = false, unique = true, length = 3)
    private String currency;

    @Column(name = "base_rate", nullable = false, precision = 19, scale = 6)
    private BigDecimal baseRate;

    @Column(name = "spread", nullable = false, precision = 19, scale = 6)
    private BigDecimal spread = BigDecimal.ZERO;

    @Column(name = "is_active", nullable = false)
    private boolean isActive = true;

    @Column(name = "updated_by", length = 255)
    private String updatedBy;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        updatedAt = LocalDateTime.now();
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }

    /**
     * Effective Rate = baseRate * (1 + spread/100)
     */
    public java.math.BigDecimal getEffectiveRate() {
        if (spread == null || spread.compareTo(java.math.BigDecimal.ZERO) == 0) return baseRate;
        java.math.BigDecimal multiplier = java.math.BigDecimal.ONE.add(
            spread.divide(java.math.BigDecimal.valueOf(100), 10, java.math.RoundingMode.HALF_UP)
        );
        return baseRate.multiply(multiplier).setScale(6, java.math.RoundingMode.HALF_UP);
    }

    // ── Getters & Setters ──────────────────────────────────────────────────────

    public UUID getId() { return id; }
    public String getCurrency() { return currency; }
    public void setCurrency(String currency) { this.currency = currency; }
    public BigDecimal getBaseRate() { return baseRate; }
    public void setBaseRate(BigDecimal baseRate) { this.baseRate = baseRate; }
    public BigDecimal getSpread() { return spread; }
    public void setSpread(BigDecimal spread) { this.spread = spread; }
    public boolean isActive() { return isActive; }
    public void setActive(boolean active) { this.isActive = active; }
    public String getUpdatedBy() { return updatedBy; }
    public void setUpdatedBy(String updatedBy) { this.updatedBy = updatedBy; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public LocalDateTime getCreatedAt() { return createdAt; }
}
