-- =============================================================================
-- V11__refactor_agent_payouts.sql — Flexible Payout Configuration
-- Migrates hardcoded columns to a unified JSON structure
-- =============================================================================

ALTER TABLE agent_profiles ADD COLUMN payout_config TEXT;

-- Migrate existing data into the JSON structure
UPDATE agent_profiles 
SET payout_config = json_build_object(
    'upi', upi_id,
    'bkash', bkash_number,
    'esewa', esewa_id
)::text;

-- Remove old columns
ALTER TABLE agent_profiles DROP COLUMN upi_id;
ALTER TABLE agent_profiles DROP COLUMN bkash_number;
ALTER TABLE agent_profiles DROP COLUMN esewa_id;
