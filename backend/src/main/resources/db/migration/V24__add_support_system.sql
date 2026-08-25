-- =============================================================================
-- V24__add_support_system.sql — Creating tables for customer care
-- =============================================================================

CREATE TABLE support_tickets (
    id UUID PRIMARY KEY,
    customer_email VARCHAR(255) NOT NULL,
    customer_name VARCHAR(255),
    subject VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    transaction_id UUID,
    transaction_external_id VARCHAR(255),
    status VARCHAR(50) NOT NULL DEFAULT 'OPEN',
    priority VARCHAR(50) NOT NULL DEFAULT 'MEDIUM',
    created_at TIMESTAMP NOT NULL,
    updated_at TIMESTAMP NOT NULL
);

CREATE TABLE ticket_responses (
    id UUID PRIMARY KEY,
    ticket_id UUID REFERENCES support_tickets(id) ON DELETE CASCADE,
    message TEXT NOT NULL,
    sender_name VARCHAR(255),
    sender_email VARCHAR(255),
    is_from_admin BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL
);

CREATE INDEX idx_support_tickets_email ON support_tickets(customer_email);
CREATE INDEX idx_support_tickets_status ON support_tickets(status);
CREATE INDEX idx_support_tickets_txn ON support_tickets(transaction_id);
