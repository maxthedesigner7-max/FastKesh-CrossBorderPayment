-- V21: Add Corridor-Specific Rates
CREATE TABLE merchant_corridor_rates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    merchant_id UUID NOT NULL REFERENCES merchant_profiles(id) ON DELETE CASCADE,
    target_currency VARCHAR(3) NOT NULL, -- e.g. BDT, PHP, NGN
    commission_rate NUMERIC(19,4) NOT NULL,
    payout_fee_rate NUMERIC(19,4) DEFAULT 0,
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT now(),
    UNIQUE (merchant_id, target_currency)
);

CREATE INDEX idx_corridor_merchant ON merchant_corridor_rates(merchant_id);
