-- V25: Security hardening — must_change_password flag + session token hash

-- Enable pgcrypto for digest() / SHA-256 hashing
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Force password change on first login for provisioned accounts
ALTER TABLE system_users
    ADD COLUMN IF NOT EXISTS must_change_password BOOLEAN NOT NULL DEFAULT FALSE;

-- Replace full JWT storage in user_sessions with a SHA-256 hash (64 hex chars).
-- The session UUID embedded in the JWT is the primary revocation key;
-- we no longer need the full token in the DB.
ALTER TABLE user_sessions
    ADD COLUMN IF NOT EXISTS token_hash VARCHAR(64);

-- Backfill: hash existing tokens where present (set to a placeholder hash so NOT NULL can be added)
UPDATE user_sessions
    SET token_hash = encode(digest(COALESCE(token, ''), 'sha256'), 'hex')
    WHERE token_hash IS NULL;

ALTER TABLE user_sessions
    ALTER COLUMN token_hash SET NOT NULL;

-- Drop the old token column (full JWTs no longer stored)
ALTER TABLE user_sessions
    DROP COLUMN IF EXISTS token;
