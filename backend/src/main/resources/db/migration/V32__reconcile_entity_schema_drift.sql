-- =============================================================================
-- V32__reconcile_entity_schema_drift.sql
--
-- Adds the remaining columns the JPA entities declare but no migration ever
-- created (they existed on the dev/prod DB only via Hibernate ddl-auto). Without
-- these a from-scratch `flyway migrate` produces a schema that fails Hibernate's
-- `ddl-auto: validate` on boot.
--
-- Derived by diffing a pure entity-generated schema (the integration-test DB,
-- `ddl-auto=create`) against a fresh Flyway run. Every statement is idempotent;
-- on an existing DB this whole file is a no-op.
--
-- V13_1 handles the two objects the migration chain itself depends on
-- (merchant_profiles.api_key_hash, user_sessions).
-- =============================================================================

-- --- agent_profiles ---------------------------------------------------------
-- V11 dropped these three legacy payout fields; the AgentProfile entity still
-- declares them, so ddl-auto re-created them. Re-add to match the entity.
ALTER TABLE agent_profiles ADD COLUMN IF NOT EXISTS upi_id        VARCHAR(100);
ALTER TABLE agent_profiles ADD COLUMN IF NOT EXISTS bkash_number  VARCHAR(50);
ALTER TABLE agent_profiles ADD COLUMN IF NOT EXISTS esewa_id      VARCHAR(100);
ALTER TABLE agent_profiles ADD COLUMN IF NOT EXISTS success_score NUMERIC;

-- --- merchant_profiles ----------------------------------------------------------
ALTER TABLE merchant_profiles ADD COLUMN IF NOT EXISTS api_key_prefix VARCHAR(32);
ALTER TABLE merchant_profiles ADD COLUMN IF NOT EXISTS allowed_ips    TEXT;
ALTER TABLE merchant_profiles ADD COLUMN IF NOT EXISTS sandbox_mode   BOOLEAN NOT NULL DEFAULT FALSE;

-- --- transactions -------------------------------------------------------------
-- Hosted-checkout / merchant-API fields (redirect + webhook URLs, free-form JSON).
ALTER TABLE transactions ADD COLUMN IF NOT EXISTS redirect_url VARCHAR(500);
ALTER TABLE transactions ADD COLUMN IF NOT EXISTS callback_url VARCHAR(500);
ALTER TABLE transactions ADD COLUMN IF NOT EXISTS metadata     TEXT;

-- --- merchant_withdrawals ---------------------------------------------------
ALTER TABLE merchant_withdrawals ADD COLUMN IF NOT EXISTS assigned_agent_id UUID;

-- --- platform_webhooks ----------------------------------------------------------
ALTER TABLE platform_webhooks ADD COLUMN IF NOT EXISTS active BOOLEAN NOT NULL DEFAULT TRUE;

-- --- system_users ------------------------------------------------------------
ALTER TABLE system_users ADD COLUMN IF NOT EXISTS mfa_backup_codes TEXT;

-- --- webhook_deliveries.id : uuid -> varchar --------------------------------
-- V10 created this PK as UUID, but the WebhookDelivery entity keys on a String
-- (the id is app-generated, e.g. UUID.toString()). Hibernate `validate` rejects
-- uuid-vs-varchar (Types#OTHER vs Types#VARCHAR). Convert in place. Guarded, so
-- it is a no-op on databases where ddl-auto already made the column varchar.
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'webhook_deliveries'
          AND column_name = 'id' AND data_type = 'uuid'
    ) THEN
        ALTER TABLE webhook_deliveries ALTER COLUMN id DROP DEFAULT;
        ALTER TABLE webhook_deliveries ALTER COLUMN id TYPE VARCHAR(255) USING id::text;
    END IF;
END $$;
