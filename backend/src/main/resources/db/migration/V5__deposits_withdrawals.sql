-- =============================================================================
-- V5__deposits_withdrawals.sql — Finance Operations Tables
-- =============================================================================

CREATE TABLE IF NOT EXISTS merchant_withdrawals (
    id UUID PRIMARY KEY,
    merchant_id UUID NOT NULL,
    merchant_name VARCHAR(255) NOT NULL,
    amount DECIMAL(19, 6) NOT NULL,
    currency VARCHAR(3) NOT NULL,
    bank_name VARCHAR(100),
    account_number VARCHAR(100),
    account_name VARCHAR(255),
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    notes TEXT,
    processed_at TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Mock data insertion removed for clean slate.
