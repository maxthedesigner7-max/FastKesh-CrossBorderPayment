-- =============================================================================
-- V13__add_transaction_trx_id.sql — SMS Automation Support
-- =============================================================================

ALTER TABLE transactions 
ADD COLUMN IF NOT EXISTS customer_trx_id VARCHAR(255),
ADD COLUMN IF NOT EXISTS is_sms_verified BOOLEAN DEFAULT FALSE;

CREATE INDEX IF NOT EXISTS idx_transactions_customer_trx ON transactions(customer_trx_id);
