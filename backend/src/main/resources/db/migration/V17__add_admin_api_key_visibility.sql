-- Add visibility columns to Admin API Keys
ALTER TABLE admin_api_keys ADD COLUMN IF NOT EXISTS api_key VARCHAR(255);
ALTER TABLE admin_api_keys ADD COLUMN IF NOT EXISTS api_key_prefix VARCHAR(32);

-- Create Platform Webhooks table if missing
CREATE TABLE IF NOT EXISTS platform_webhooks (
    id UUID PRIMARY KEY,
    url VARCHAR(500) NOT NULL,
    events VARCHAR(500),
    secret VARCHAR(255),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
