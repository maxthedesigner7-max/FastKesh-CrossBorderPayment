-- =============================================================================
-- V13_1__reconcile_seed_prerequisites.sql
--
-- The Flyway chain was retrofitted onto a database that Hibernate had already
-- built with ddl-auto, so a few objects the entities rely on were never captured
-- as migrations. On an existing dev/prod DB these already exist (from auto-DDL);
-- this migration is a no-op there. On a from-scratch `flyway migrate` it makes
-- the chain actually apply.
--
-- This one runs *before* V14 (seed data) and V25 (session hardening), both of
-- which touch objects created here:
--   * V14 inserts merchant_profiles.api_key_hash
--   * V25 ALTERs user_sessions (add token_hash, backfill from token, drop token)
--
-- The rest of the entity/schema drift is reconciled at the end of the chain in
-- V32__reconcile_entity_schema_drift.sql.
--
-- Out-of-order application: this file has a lower version than migrations already
-- applied on existing databases, so `spring.flyway.out-of-order=true` is set in
-- application.yml. It is safe here — every statement is guarded with IF [NOT]
-- EXISTS and is idempotent.
-- =============================================================================

-- --- merchant_profiles.api_key_hash (SHA-256 hex of the API key) --------------
-- Referenced by V14's seed INSERT; no migration ever created it.
ALTER TABLE merchant_profiles
    ADD COLUMN IF NOT EXISTS api_key_hash VARCHAR(64);

-- --- user_sessions -----------------------------------------------------------
-- Never created by a migration; V25 assumes it exists. Created here with the
-- full entity shape *plus* a legacy nullable `token` column so V25's
-- backfill (`UPDATE ... COALESCE(token, '')`) and `DROP COLUMN IF EXISTS token`
-- run exactly as written. After V25 the shape matches the JPA entity:
-- token dropped, token_hash NOT NULL.
CREATE TABLE IF NOT EXISTS user_sessions (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_email     VARCHAR(255) NOT NULL,
    token          TEXT,
    token_hash     VARCHAR(64),
    device         VARCHAR(255),
    ip_address     VARCHAR(255),
    user_agent     VARCHAR(255),
    is_revoked     BOOLEAN NOT NULL DEFAULT FALSE,
    created_at     TIMESTAMP DEFAULT NOW(),
    last_active_at TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_user_sessions_email ON user_sessions (user_email);
