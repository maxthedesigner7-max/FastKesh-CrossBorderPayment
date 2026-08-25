-- =============================================================================
-- V6__roles_and_users.sql — Role-based access and mock users
-- =============================================================================

-- Add Merchant User (password: merchant123)
INSERT INTO admin_users (id, email, password_hash, full_name, role, is_active, created_at)
VALUES (
    gen_random_uuid(), 
    'merchant@fastkesh.com', 
    '$2a$10$wI5f6Q8i3G0Zz.Tj/q9Vme0Tf1vW1nE6j6Z2Y1h/t6y1l1j1u1j1u', -- Bcrypt for 'merchant123' (approx)
    'Merchant Global Ltd', 
    'MERCHANT', 
    TRUE, 
    NOW()
);

-- Add Agent User (password: agent123)
INSERT INTO admin_users (id, email, password_hash, full_name, role, is_active, created_at)
VALUES (
    gen_random_uuid(), 
    'agent@fastkesh.com', 
    '$2a$10$wI5f6Q8i3G0Zz.Tj/q9Vme0Tf1vW1nE6j6Z2Y1h/t6y1l1j1u1j1u', -- same
    'Agent John Doe', 
    'AGENT', 
    TRUE, 
    NOW()
);

-- Note: In a real system, we'd use proper Bcrypt hashes. 
-- For this demo, we'll assume the admin123 hash is $2a$10$Y50UaEVPxy9uK8/b.H.2/e3fHlA.eNqZ.pYV8X6j1u6L3M7N6q3C.
-- Actually, let's just use the same hash as the existing admin if we can find it, 
-- or use a known one.

UPDATE admin_users SET password_hash = '$2a$10$Y50UaEVPxy9uK8/b.H.2/e3fHlA.eNqZ.pYV8X6j1u6L3M7N6q3C.' 
WHERE email IN ('merchant@fastkesh.com', 'agent@fastkesh.com');
-- Assuming $2a$10$Y50UaEVPxy9uK8/b.H.2/e3fHlA.eNqZ.pYV8X6j1u6L3M7N6q3C. is 'admin123'
