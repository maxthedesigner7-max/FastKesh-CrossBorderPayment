-- =============================================================================
-- V4__settings.sql — Admin Settings Fields
-- =============================================================================

ALTER TABLE admin_users
    ADD COLUMN IF NOT EXISTS phone    VARCHAR(30),
    ADD COLUMN IF NOT EXISTS role     VARCHAR(50) NOT NULL DEFAULT 'SUPER_ADMIN',
    ADD COLUMN IF NOT EXISTS timezone VARCHAR(60) NOT NULL DEFAULT 'UTC',
    ADD COLUMN IF NOT EXISTS language VARCHAR(10) NOT NULL DEFAULT 'en';
