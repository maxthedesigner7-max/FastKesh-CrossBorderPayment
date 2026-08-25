-- =============================================================================
-- V10__consolidate_schema.sql — Consolidation of Hibernate-managed tables
-- Ensures all core entities are tracked by Flyway for production consistency
-- =============================================================================

-- 1. Agent Commissions: Tracking earnings for liquidity partners
CREATE TABLE IF NOT EXISTS agent_commissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    agent_id UUID NOT NULL,
    transaction_id UUID NOT NULL,
    amount NUMERIC(19,6) NOT NULL,
    currency VARCHAR(3) NOT NULL DEFAULT 'USD',
    status VARCHAR(20) NOT NULL DEFAULT 'EARNED',
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- 2. Agent Withdrawals: Principal and Commission payout requests
CREATE TABLE IF NOT EXISTS agent_withdrawals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    agent_id UUID NOT NULL,
    agent_name VARCHAR(255) NOT NULL,
    amount NUMERIC(19,6) NOT NULL,
    currency VARCHAR(3) NOT NULL DEFAULT 'USD',
    payout_method VARCHAR(50),
    account_details VARCHAR(255),
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    notes TEXT,
    processed_at TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- 3. Audit Logs: High-level administrative action tracking
CREATE TABLE IF NOT EXISTS audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    performer_email VARCHAR(255) NOT NULL,
    performer_name VARCHAR(255) NOT NULL,
    action VARCHAR(50) NOT NULL,
    target_type VARCHAR(50),
    target_id VARCHAR(255),
    details TEXT,
    ip_address VARCHAR(50) NOT NULL,
    timestamp TIMESTAMP NOT NULL DEFAULT NOW()
);

-- 4. Disputes: Transaction conflict resolution records
CREATE TABLE IF NOT EXISTS disputes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    transaction_id UUID NOT NULL,
    transaction_external_id VARCHAR(255) NOT NULL,
    merchant_id UUID NOT NULL,
    merchant_name VARCHAR(255) NOT NULL,
    reason TEXT NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    admin_notes TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    resolved_at TIMESTAMP
);

-- 5. Settlements: Bulk payout records to global merchants
CREATE TABLE IF NOT EXISTS settlements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    merchant_id UUID NOT NULL,
    merchant_name VARCHAR(255) NOT NULL,
    amount_usd NUMERIC(19,6) NOT NULL,
    currency VARCHAR(3) NOT NULL DEFAULT 'USD',
    destination_bank VARCHAR(255) NOT NULL,
    destination_account VARCHAR(255) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    processed_at TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- 6. Risk Alerts: Automated threat detection flags
CREATE TABLE IF NOT EXISTS risk_alerts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    transaction_id UUID NOT NULL,
    risk_score INTEGER NOT NULL,
    reasons TEXT,
    status VARCHAR(20) NOT NULL DEFAULT 'OPEN',
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    resolved_at TIMESTAMP
);

-- 7. Webhook Deliveries: Asynchronous callback tracking
CREATE TABLE IF NOT EXISTS webhook_deliveries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    merchant_id VARCHAR(255),
    transaction_id VARCHAR(255),
    event_type VARCHAR(50),
    url VARCHAR(500),
    signature VARCHAR(255),
    timestamp BIGINT,
    payload TEXT,
    status VARCHAR(20),
    response_code INTEGER,
    attempts INTEGER,
    next_retry_at TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- 8. Notifications: System-wide alerts for all portal users
CREATE TABLE IF NOT EXISTS notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_email VARCHAR(255) NOT NULL,
    title VARCHAR(255) NOT NULL,
    message VARCHAR(1000) NOT NULL,
    type VARCHAR(20) NOT NULL DEFAULT 'INFO',
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- 9. Admin API Keys: Secure programmatic access management
CREATE TABLE IF NOT EXISTS admin_api_keys (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    key_hash VARCHAR(255) NOT NULL,
    label VARCHAR(255) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    last_used TIMESTAMP,
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE'
);

-- 10. Performance Indexes
CREATE INDEX IF NOT EXISTS idx_commissions_agent ON agent_commissions(agent_id);
CREATE INDEX IF NOT EXISTS idx_withdrawals_agent ON agent_withdrawals(agent_id);
CREATE INDEX IF NOT EXISTS idx_disputes_txn ON disputes(transaction_id);
CREATE INDEX IF NOT EXISTS idx_alerts_txn ON risk_alerts(transaction_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_email, is_read);
