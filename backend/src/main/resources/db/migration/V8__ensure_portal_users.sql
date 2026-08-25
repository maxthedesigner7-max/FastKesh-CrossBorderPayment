-- =============================================================================
-- V8__ensure_portal_users.sql — Absolute check for portal users
-- =============================================================================

-- Ensure Merchant User exists with correct password 'admin123'
INSERT INTO admin_users (email, password_hash, full_name, role, is_active)
VALUES (
    'merchant@fastkesh.com', 
    '$2a$10$8.UnVuG9HHgffUDAlk8qfOuVGkqRzgVymGe07xd00DMxs.7uKCQqO', 
    'Merchant Global Ltd', 
    'MERCHANT', 
    TRUE
)
ON CONFLICT (email) DO UPDATE SET 
    password_hash = EXCLUDED.password_hash,
    role = EXCLUDED.role,
    is_active = TRUE;

-- Ensure Agent User exists with correct password 'admin123'
INSERT INTO admin_users (email, password_hash, full_name, role, is_active)
VALUES (
    'agent@fastkesh.com', 
    '$2a$10$8.UnVuG9HHgffUDAlk8qfOuVGkqRzgVymGe07xd00DMxs.7uKCQqO', 
    'Agent John Doe', 
    'AGENT', 
    TRUE
)
ON CONFLICT (email) DO UPDATE SET 
    password_hash = EXCLUDED.password_hash,
    role = EXCLUDED.role,
    is_active = TRUE;
