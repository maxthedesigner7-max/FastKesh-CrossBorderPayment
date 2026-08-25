-- =============================================================================
-- FastKesh System Reset Script — FRESH START
-- =============================================================================

-- 1. Disable triggers to allow truncation of foreign key relationships
SET session_replication_role = 'replica';

-- 2. Clear operational data tables
TRUNCATE TABLE transactions CASCADE;
TRUNCATE TABLE ledger_entries CASCADE;
TRUNCATE TABLE bank_deposits CASCADE;
TRUNCATE TABLE agent_withdrawals CASCADE;
TRUNCATE TABLE merchant_withdrawals CASCADE;
TRUNCATE TABLE agent_profiles CASCADE;
TRUNCATE TABLE merchant_profiles CASCADE;

-- 3. Remove non-admin portal users (Merchants and Agents)
DELETE FROM admin_users WHERE email != 'admin@fastkesh.com';

-- 4. Reset FX Rates to standard baseline (Optional but recommended for fresh test)
UPDATE fx_rates SET base_rate = 110.00, spread = 2.00 WHERE currency = 'BDT';
UPDATE fx_rates SET base_rate = 83.50,  spread = 1.50 WHERE currency = 'INR';
UPDATE fx_rates SET base_rate = 133.00, spread = 3.00 WHERE currency = 'NPR';

-- 5. Re-enable triggers
SET session_replication_role = 'origin';

-- DONE: System is now in "Day Zero" state.
