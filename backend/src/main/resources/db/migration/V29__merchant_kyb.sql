-- V29: merchant KYB (Know Your Business) — real onboarding fields + a status the
--      admin drives. Applications in a prohibited category are refused up front.

ALTER TABLE merchant_profiles
    ADD COLUMN IF NOT EXISTS category                    VARCHAR(40),
    ADD COLUMN IF NOT EXISTS registration_no             VARCHAR(80),
    ADD COLUMN IF NOT EXISTS owner_name                  VARCHAR(160),
    ADD COLUMN IF NOT EXISTS expected_monthly_volume_usd NUMERIC(19,2),
    ADD COLUMN IF NOT EXISTS use_case                    TEXT,
    ADD COLUMN IF NOT EXISTS kyb_status                  VARCHAR(24) NOT NULL DEFAULT 'NOT_SUBMITTED',
    ADD COLUMN IF NOT EXISTS kyb_notes                   TEXT;

-- NOT_SUBMITTED | SUBMITTED | VERIFIED | REJECTED
