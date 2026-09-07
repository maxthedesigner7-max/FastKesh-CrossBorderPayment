package com.fastkesh.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.UUID;

/**
 * KycApplication — one verification application per agent or merchant.
 *
 * The applicant fills it from their portal (DRAFT → SUBMITTED); an admin reviews
 * it in a single queue and drives {@code status}. On APPROVED the matching
 * profile is activated; on REJECTED the {@code rejectionReason} is shown back to
 * the applicant so they can fix and resubmit.
 */
@Entity
@Table(name = "kyc_applications")
@Getter
@Setter
@NoArgsConstructor
public class KycApplication {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Enumerated(EnumType.STRING)
    @Column(name = "subject_type", nullable = false, length = 16)
    private KycSubjectType subjectType;

    @Column(name = "subject_id", nullable = false)
    private UUID subjectId;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 24)
    private KycStatus status = KycStatus.DRAFT;

    // ── contact / identity (shared) ──────────────────────────────
    @Column(name = "legal_name", length = 200)      private String legalName;
    @Column(name = "contact_email", length = 200)   private String contactEmail;
    @Column(name = "contact_phone", length = 40)    private String contactPhone;
    @Column(name = "country_code", length = 3)      private String countryCode;
    @Column(name = "address_line", length = 300)    private String addressLine;
    @Column(name = "city", length = 120)            private String city;
    @Column(name = "postal_code", length = 20)      private String postalCode;

    // ── individual (agent) ───────────────────────────────────────
    @Column(name = "date_of_birth")                 private LocalDate dateOfBirth;
    @Column(name = "national_id_number", length = 80) private String nationalIdNumber;

    // ── business (merchant) ──────────────────────────────────────
    @Column(name = "business_name", length = 200)   private String businessName;
    @Column(name = "registration_no", length = 80)  private String registrationNo;
    @Column(name = "business_category", length = 60) private String businessCategory;
    @Column(name = "website", length = 300)          private String website;
    @Column(name = "owner_name", length = 160)       private String ownerName;
    @Column(name = "expected_monthly_volume_usd", precision = 19, scale = 2)
    private BigDecimal expectedMonthlyVolumeUsd;
    @Column(name = "use_case", columnDefinition = "TEXT") private String useCase;

    // ── payout / settlement bank ─────────────────────────────────
    @Column(name = "bank_account_name", length = 200)   private String bankAccountName;
    @Column(name = "bank_account_number", length = 80)   private String bankAccountNumber;
    @Column(name = "bank_name", length = 160)            private String bankName;

    // ── review ───────────────────────────────────────────────────
    @Column(name = "submitted_at")                  private LocalDateTime submittedAt;
    @Column(name = "reviewed_at")                   private LocalDateTime reviewedAt;
    @Column(name = "reviewed_by", length = 200)     private String reviewedBy;
    @Column(name = "review_notes", columnDefinition = "TEXT")     private String reviewNotes;
    @Column(name = "rejection_reason", columnDefinition = "TEXT") private String rejectionReason;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @PrePersist
    void onCreate() {
        createdAt = LocalDateTime.now();
        updatedAt = createdAt;
    }

    @PreUpdate
    void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
}
