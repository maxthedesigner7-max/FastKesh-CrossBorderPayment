-- =============================================================================
-- FastKesh — System Reset ("Day Zero")
-- =============================================================================
-- Wipes ALL operational / test data. Keeps the schema, the three canonical
-- portal login accounts (system_users), FX rates, and platform config.
--
-- Run against the app database, e.g.:
--   psql "$DATABASE_URL" -f backend/src/main/resources/db/reset_system.sql
--
-- After running, restart the backend with the `seed` profile — DataInitializer
-- re-creates the demo merchant + agent profiles (and a fresh merchant API key,
-- printed to the log) for the merchant@ / agent@fastkesh.com logins.
-- =============================================================================

BEGIN;

-- All operational data. TRUNCATE ... CASCADE resolves FK order itself.
TRUNCATE TABLE
    transactions,
    ledger_entries,
    agent_commissions,
    webhook_deliveries,
    bank_deposits,
    deposits,
    agent_withdrawals,
    merchant_withdrawals,
    settlements,
    disputes,
    risk_alerts,
    approval_requests,
    support_tickets,
    ticket_responses,
    notifications,
    audit_logs,
    admin_activities,
    user_sessions,
    merchant_corridor_rates,
    agent_profiles,
    merchant_profiles
RESTART IDENTITY CASCADE;

-- Drop any stray portal accounts; keep only the three canonical logins.
DELETE FROM system_users
WHERE email NOT IN ('admin@fastkesh.com', 'merchant@fastkesh.com', 'agent@fastkesh.com');

-- Reset FX rates to a known baseline (kept, not truncated).
UPDATE fx_rates SET base_rate = 110.00, spread = 2.00, is_active = true WHERE currency = 'BDT';
UPDATE fx_rates SET base_rate = 56.00,  spread = 2.00, is_active = true WHERE currency = 'PHP';

COMMIT;

-- Kept intact: system_users (3 logins), fx_rates, interest_rate_history,
-- admin_api_keys, platform_webhooks, flyway_schema_history.
