-- =============================================================================
-- Admin Users & Authentication — V2 Migration
-- =============================================================================

CREATE TABLE admin_users (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email           VARCHAR(255) NOT NULL UNIQUE,
    password_hash   VARCHAR(255) NOT NULL,
    full_name       VARCHAR(255) NOT NULL,
    last_login      TIMESTAMP,
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Seed Default Admin: admin@fastkesh.com / admin123
-- (Hash is BCrypt for 'admin123')
INSERT INTO admin_users (email, password_hash, full_name)
VALUES ('admin@fastkesh.com', '$2a$10$8.UnVuG9HHgffUDAlk8qfOuVGkqRzgVymGe07xd00DMxs.7uKCQqO', 'Super Admin');
