-- Add interest/commission rates to merchant profiles
ALTER TABLE merchant_profiles 
ADD COLUMN commission_rate DECIMAL(19, 4) DEFAULT 90.00,
ADD COLUMN payout_fee_rate DECIMAL(19, 4) DEFAULT 0.00;

-- Add commission rate to agent profiles
ALTER TABLE agent_profiles 
ADD COLUMN commission_rate DECIMAL(19, 4) DEFAULT 3.00;

-- Comment on columns for clarity
COMMENT ON COLUMN merchant_profiles.commission_rate IS 'Percentage of the spread earned by the merchant (e.g. 90.00 = 90%)';
COMMENT ON COLUMN merchant_profiles.payout_fee_rate IS 'Percentage fee charged for withdrawals/payouts (e.g. 1.50 = 1.5%)';
COMMENT ON COLUMN agent_profiles.commission_rate IS 'Percentage of the spread earned by the agent (e.g. 3.00 = 3%)';
