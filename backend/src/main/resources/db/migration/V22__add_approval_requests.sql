-- V22: Maker-Checker Approval System
CREATE TABLE approval_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    requested_by VARCHAR(255) NOT NULL, -- Email of the maker
    action_type VARCHAR(100) NOT NULL, -- e.g., UPDATE_MERCHANT_RATE, UPDATE_CORRIDOR_RATE
    entity_id UUID NOT NULL,          -- ID of the merchant/agent being modified
    new_data JSONB NOT NULL,           -- The proposed changes (as JSON)
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING', -- PENDING, APPROVED, REJECTED
    approved_by VARCHAR(255),          -- Email of the checker
    rejection_reason TEXT,
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT now()
);

CREATE INDEX idx_approval_status ON approval_requests(status);
CREATE INDEX idx_approval_requester ON approval_requests(requested_by);
