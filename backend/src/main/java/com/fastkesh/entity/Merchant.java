package com.fastkesh.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;
import java.util.UUID;

/**
 * Merchant — An overseas business that receives USD digital credits.
 *
 * Merchants integrate via REST API + Webhooks. They never touch cash.
 * Their balance is derived entirely from the immutable ledger.
 */
@Entity
@Table(name = "merchant_profiles")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class Merchant {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "business_name", nullable = false, length = 255)
    private String businessName;

    @Column(name = "contact_email", nullable = false, unique = true, length = 255)
    private String contactEmail;

    @Column(name = "contact_phone", length = 50)
    private String contactPhone;

    @Column(name = "website", length = 500)
    private String website;

    @Column(name = "country_code", length = 2)
    private String countryCode;

    @Column(name = "currency", nullable = false, length = 3)
    private String currency = "USD";

    /** Plaintext API key — surfaced to the caller only on create / regenerate, never accepted as input. */
    @Column(name = "api_key", unique = true, length = 255)
    @JsonProperty(access = JsonProperty.Access.READ_ONLY)
    private String apiKey;

    @Column(name = "api_key_hash", unique = true, length = 64)
    @JsonIgnore
    private String apiKeyHash;

    @Column(name = "api_key_prefix", length = 32)
    @JsonProperty(access = JsonProperty.Access.READ_ONLY)
    private String apiKeyPrefix;

    @Column(name = "webhook_url", length = 500)
    private String webhookUrl;

    /**
     * Used to sign outbound webhook payloads via HMAC-SHA256. Never serialized on
     * the entity; the merchant reads it via the dedicated /api/merchant/api-config.
     */
    @Column(name = "webhook_secret", length = 255)
    @JsonIgnore
    private String webhookSecret;

    /** Transient — a one-time temporary portal password, returned only in the create response. */
    @Transient
    @JsonProperty(access = JsonProperty.Access.READ_ONLY)
    private String tempPassword;

    @Column(name = "kyc_verified", nullable = false)
    private boolean kycVerified = false;

    @Column(name = "sandbox_mode", nullable = false, columnDefinition = "boolean default false")
    private boolean sandboxMode = false;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 20)
    private MerchantStatus status = MerchantStatus.PENDING;

    @Column(name = "allowed_ips", columnDefinition = "TEXT")
    private String allowedIps;

    @Column(name = "commission_rate", precision = 19, scale = 4)
    private java.math.BigDecimal commissionRate = new java.math.BigDecimal("90.00");

    @Column(name = "payout_fee_rate", precision = 19, scale = 4)
    private java.math.BigDecimal payoutFeeRate = java.math.BigDecimal.ZERO;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        updatedAt = LocalDateTime.now();
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
}

