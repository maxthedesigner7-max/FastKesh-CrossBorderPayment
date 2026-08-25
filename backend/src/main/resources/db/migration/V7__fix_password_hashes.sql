-- =============================================================================
-- V7__fix_password_hashes.sql — Syncing hashes to 'admin123'
-- =============================================================================

-- Correct Bcrypt hash for 'admin123' used in V2
-- $2a$10$8.UnVuG9HHgffUDAlk8qfOuVGkqRzgVymGe07xd00DMxs.7uKCQqO

UPDATE admin_users 
SET password_hash = '$2a$10$8.UnVuG9HHgffUDAlk8qfOuVGkqRzgVymGe07xd00DMxs.7uKCQqO'
WHERE email IN ('merchant@fastkesh.com', 'agent@fastkesh.com');

-- Ensure they are active and have correct roles
UPDATE admin_users SET role = 'MERCHANT', is_active = TRUE WHERE email = 'merchant@fastkesh.com';
UPDATE admin_users SET role = 'AGENT', is_active = TRUE WHERE email = 'agent@fastkesh.com';
