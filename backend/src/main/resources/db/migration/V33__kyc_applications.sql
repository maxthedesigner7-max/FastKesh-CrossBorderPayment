-- V33: KYC / KYB applications — agents and merchants submit a verification
--      application from their portal; an admin reviews it in one queue and
--      approves / rejects / asks for more info.
--
-- One live application row per subject (agent_profiles.id or merchant_profiles.id).
-- Documents are stored inline as BYTEA (small files, admin-only download).
-- status: DRAFT | SUBMITTED | IN_REVIEW | MORE_INFO | APPROVED | REJECTED

CREATE TABLE IF NOT EXISTS kyc_applications (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    subject_type                VARCHAR(16)  NOT NULL,          -- AGENT | MERCHANT
    subject_id                  UUID         NOT NULL,
    status                      VARCHAR(24)  NOT NULL DEFAULT 'DRAFT',

    -- contact / identity (shared)
    legal_name                  VARCHAR(200),
    contact_email               VARCHAR(200),
    contact_phone               VARCHAR(40),
    country_code                VARCHAR(3),
    address_line                VARCHAR(300),
    city                        VARCHAR(120),
    postal_code                 VARCHAR(20),

    -- individual (agent)
    date_of_birth               DATE,
    national_id_number          VARCHAR(80),

    -- business (merchant)
    business_name               VARCHAR(200),
    registration_no             VARCHAR(80),
    business_category           VARCHAR(60),
    website                     VARCHAR(300),
    owner_name                  VARCHAR(160),
    expected_monthly_volume_usd NUMERIC(19,2),
    use_case                    TEXT,

    -- payout / settlement bank
    bank_account_name           VARCHAR(200),
    bank_account_number         VARCHAR(80),
    bank_name                   VARCHAR(160),

    -- review
    submitted_at                TIMESTAMP,
    reviewed_at                 TIMESTAMP,
    reviewed_by                 VARCHAR(200),
    review_notes                TEXT,          -- internal, admin-only
    rejection_reason            TEXT,          -- shown to the applicant

    created_at                  TIMESTAMP NOT NULL DEFAULT now(),
    updated_at                  TIMESTAMP NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS ux_kyc_applications_subject
    ON kyc_applications (subject_type, subject_id);
CREATE INDEX IF NOT EXISTS ix_kyc_applications_status
    ON kyc_applications (status);

CREATE TABLE IF NOT EXISTS kyc_documents (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    application_id  UUID NOT NULL REFERENCES kyc_applications (id) ON DELETE CASCADE,
    doc_type        VARCHAR(40)  NOT NULL,      -- NATIONAL_ID | BUSINESS_REGISTRATION | PROOF_OF_ADDRESS | BANK_PROOF | OTHER
    file_name       VARCHAR(255) NOT NULL,
    content_type    VARCHAR(120) NOT NULL,
    size_bytes      BIGINT       NOT NULL,
    bytes           BYTEA        NOT NULL,
    uploaded_at     TIMESTAMP    NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS ix_kyc_documents_application
    ON kyc_documents (application_id);
