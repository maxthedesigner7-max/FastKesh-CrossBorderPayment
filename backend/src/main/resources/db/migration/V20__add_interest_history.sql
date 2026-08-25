-- V20: Add Interest Rate History Tracking
CREATE TABLE interest_rate_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entity_type VARCHAR(20) NOT NULL, -- MERCHANT | AGENT
    entity_id UUID NOT NULL,
    field_name VARCHAR(50) NOT NULL, -- commission_rate | payout_fee_rate
    old_value NUMERIC(19,4),
    new_value NUMERIC(19,4) NOT NULL,
    changed_by_email VARCHAR(255),
    reason TEXT,
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT now()
);

CREATE INDEX idx_interest_history_entity ON interest_rate_history(entity_type, entity_id);
CREATE INDEX idx_interest_history_created ON interest_rate_history(created_at);
