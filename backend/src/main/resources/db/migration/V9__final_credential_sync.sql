-- =============================================================================
-- V9__final_credential_sync.sql — Syncing all portal users to working hash
-- =============================================================================

-- The confirmed working hash for 'admin123' from the running DB
-- $2a$10$bS/QNmKzAveMoAxWmr5BkOtRecNVfxvPidTCOmZ06456e9g4DheYW

UPDATE admin_users 
SET password_hash = '$2a$10$bS/QNmKzAveMoAxWmr5BkOtRecNVfxvPidTCOmZ06456e9g4DheYW'
WHERE email IN ('merchant@fastkesh.com', 'agent@fastkesh.com', 'admin@fastkesh.com');

-- Ensure roles are strictly assigned
UPDATE admin_users SET role = 'MERCHANT' WHERE email = 'merchant@fastkesh.com';
UPDATE admin_users SET role = 'AGENT'    WHERE email = 'agent@fastkesh.com';
UPDATE admin_users SET role = 'SUPER_ADMIN' WHERE email = 'admin@fastkesh.com';
