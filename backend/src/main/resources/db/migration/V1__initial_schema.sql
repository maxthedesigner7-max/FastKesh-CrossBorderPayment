-- =============================================================================
-- Atomic Swap Engine — V1 Schema Migration
-- Creates all core tables for the double-entry ledger system
-- =============================================================================

-- FX Rates: Dynamic pricing per currency pair
CREATE TABLE fx_rates (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    currency    VARCHAR(3) UNIQUE NOT NULL,
    base_rate   NUMERIC(19,6) NOT NULL,
    spread      NUMERIC(19,6) NOT NULL DEFAULT 0,
    is_active   BOOLEAN NOT NULL DEFAULT TRUE,
    updated_by  VARCHAR(255),
    updated_at  TIMESTAMP NOT NULL DEFAULT NOW(),
    created_at  TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Agent Profiles: Pre-funded float holders (local payment collectors)
CREATE TABLE agent_profiles (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    full_name           VARCHAR(255) NOT NULL,
    email               VARCHAR(255) NOT NULL UNIQUE,
    phone               VARCHAR(50),
    country_code        VARCHAR(2) NOT NULL,
    supported_currency  VARCHAR(3) NOT NULL,
    upi_id              VARCHAR(255),
    bkash_number        VARCHAR(50),
    esewa_id            VARCHAR(255),
    unique_reference    VARCHAR(100) UNIQUE,
    float_limit_usd     NUMERIC(19,6) NOT NULL DEFAULT 10000.00,
    status              VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    device_id           VARCHAR(255),
    last_heartbeat      TIMESTAMP,
    created_at          TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Merchant Profiles: Overseas businesses that receive USD credits
CREATE TABLE merchant_profiles (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_name   VARCHAR(255) NOT NULL,
    contact_email   VARCHAR(255) NOT NULL UNIQUE,
    contact_phone   VARCHAR(50),
    website         VARCHAR(500),
    country_code    VARCHAR(2),
    currency        VARCHAR(3) NOT NULL DEFAULT 'USD',
    api_key         VARCHAR(255) UNIQUE,
    webhook_url     VARCHAR(500),
    webhook_secret  VARCHAR(255),
    kyc_verified    BOOLEAN NOT NULL DEFAULT FALSE,
    status          VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    created_at      TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Transactions: The atomic swap records
CREATE TABLE transactions (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    external_id         VARCHAR(255) NOT NULL UNIQUE,
    merchant_id         UUID NOT NULL,
    assigned_agent_id   UUID,
    usd_amount          NUMERIC(19,6) NOT NULL,
    local_amount        NUMERIC(19,6),
    target_currency     VARCHAR(3) NOT NULL,
    fx_rate             NUMERIC(19,6),
    spread              NUMERIC(19,6),
    state               VARCHAR(30) NOT NULL DEFAULT 'INIT',
    provider            VARCHAR(50),
    provider_reference  VARCHAR(255),
    payment_page_token  VARCHAR(255) UNIQUE,
    expires_at          TIMESTAMP,
    completed_at        TIMESTAMP,
    failure_reason      TEXT,
    created_at          TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Ledger Entries: The immutable brain — NEVER UPDATE, NEVER DELETE
CREATE TABLE ledger_entries (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    transaction_id  UUID,
    account_id      VARCHAR(255) NOT NULL,
    account_type    VARCHAR(20) NOT NULL,
    entry_type      VARCHAR(10) NOT NULL,
    currency        VARCHAR(3) NOT NULL,
    amount          NUMERIC(19,6) NOT NULL,
    balance_after   NUMERIC(19,6) NOT NULL,
    description     TEXT,
    reference       VARCHAR(255),
    created_at      TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Bank Deposits: Records ingested from bank statements for reconciliation
CREATE TABLE bank_deposits (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    agent_reference VARCHAR(100),
    matched_agent_id UUID,
    amount          NUMERIC(19,6) NOT NULL,
    currency        VARCHAR(3) NOT NULL,
    bank_txn_id     VARCHAR(255) NOT NULL UNIQUE,
    status          VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    rejection_reason TEXT,
    processed_at    TIMESTAMP,
    created_at      TIMESTAMP NOT NULL DEFAULT NOW()
);

-- =============================================================================
-- Indexes for performance
-- =============================================================================
CREATE INDEX idx_ledger_account_currency ON ledger_entries (account_id, currency);
CREATE INDEX idx_ledger_transaction ON ledger_entries (transaction_id);
CREATE INDEX idx_ledger_created_at ON ledger_entries (created_at DESC);
CREATE INDEX idx_transactions_merchant ON transactions (merchant_id);
CREATE INDEX idx_transactions_agent ON transactions (assigned_agent_id);
CREATE INDEX idx_transactions_state ON transactions (state);
CREATE INDEX idx_transactions_external ON transactions (external_id);
CREATE INDEX idx_bank_deposits_reference ON bank_deposits (agent_reference);

-- =============================================================================
-- Seed: Initial FX rates
-- =============================================================================
INSERT INTO fx_rates (currency, base_rate, spread, is_active) VALUES
    ('BDT', 110.00, 2.00, TRUE),   -- Bangladeshi Taka (bKash)
    ('INR', 83.50,  1.50, TRUE),   -- Indian Rupee (UPI)
    ('NPR', 133.00, 3.00, TRUE);   -- Nepalese Rupee (eSewa)
