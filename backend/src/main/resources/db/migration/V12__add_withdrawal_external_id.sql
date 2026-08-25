-- =============================================================================
-- V12__add_withdrawal_external_id.sql — Idempotency for Payouts
-- =============================================================================

ALTER TABLE merchant_withdrawals ADD COLUMN IF NOT EXISTS external_id VARCHAR(255) UNIQUE;
CREATE INDEX IF NOT EXISTS idx_withdrawals_external ON merchant_withdrawals(external_id);
