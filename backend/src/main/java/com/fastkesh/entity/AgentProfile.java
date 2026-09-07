package com.fastkesh.entity;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

/**
 * AgentProfile — A local payment collector who pre-funds their float.
 */
@Entity
@Table(name = "agent_profiles")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class AgentProfile {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "full_name", nullable = false, length = 255)
    private String fullName;

    @Column(name = "email", nullable = false, unique = true, length = 255)
    private String email;

    @Column(name = "phone", length = 50)
    private String phone;

    @Column(name = "country_code", nullable = false, length = 2)
    private String countryCode;

    @Column(name = "supported_currency", nullable = false, length = 3)
    private String supportedCurrency;

    @Column(name = "payout_config", columnDefinition = "TEXT")
    private String payoutConfig; // JSON representation of available payout methods (e.g. {"bkash": "...", "upi": "..."})

    @Column(name = "unique_reference", unique = true, length = 100)
    private String uniqueReference;

    @Column(name = "float_limit_usd", nullable = false, precision = 19, scale = 6)
    private BigDecimal floatLimitUsd = new BigDecimal("10000.00");

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 20)
    private AgentStatus status = AgentStatus.PENDING;

    @Column(name = "success_score", precision = 5, scale = 2)
    private BigDecimal successScore = new BigDecimal("1.00");

    @Column(name = "device_id", length = 255)
    private String deviceId;

    @Column(name = "upi_id", length = 100)
    private String upiId;

    @Column(name = "bkash_number", length = 50)
    private String bkashNumber;

    @Column(name = "esewa_id", length = 100)
    private String esewaId;

    @Column(name = "commission_rate", precision = 19, scale = 4)
    private BigDecimal commissionRate = new BigDecimal("3.00");

    @Column(name = "last_heartbeat")
    private LocalDateTime lastHeartbeat;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    /** Transient — a one-time temporary portal password, returned only in the create response. */
    @Transient
    @JsonProperty(access = JsonProperty.Access.READ_ONLY)
    private String tempPassword;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        updatedAt = LocalDateTime.now();
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }

    public BigDecimal getSuccessScore() { 
        return successScore != null ? successScore : new BigDecimal("1.00"); 
    }
}

