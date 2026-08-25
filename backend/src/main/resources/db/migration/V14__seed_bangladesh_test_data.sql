-- =============================================================================
-- V14__seed_bangladesh_test_data.sql — Ready-to-use testing data
-- =============================================================================

-- 1. Create a Test Merchant with a known API Key
INSERT INTO merchant_profiles (id, business_name, contact_email, api_key, api_key_hash, status, currency, kyc_verified)
VALUES (
    'e0a0a0a0-e0a0-4a0a-8a0a-e0a0a0a0a0a0', 
    'Bangladesh Test Store', 
    'test-bd@fastkesh.com', 
    'sk_test_bangladesh_12345', 
    'f66366b35ef6623252b3fbcbe60d2b514960d99acf3342c5eeca6fc6869f1342',
    'ACTIVE', 
    'USD', 
    TRUE
)
ON CONFLICT (contact_email) DO UPDATE SET 
    api_key = 'sk_test_bangladesh_12345',
    api_key_hash = 'f66366b35ef6623252b3fbcbe60d2b514960d99acf3342c5eeca6fc6869f1342';

-- 2. Create a Test Agent with the phone number used in our SMS demo
INSERT INTO agent_profiles (id, full_name, email, phone, country_code, supported_currency, status, float_limit_usd)
VALUES (
    'f0f0f0f0-f0f0-4f0f-8f0f-f0f0f0f0f0f0', 
    'Dhaka Liquidity Agent', 
    'agent-dhaka@fastkesh.com', 
    '+8801234567890', 
    'BD', 
    'BDT', 
    'ACTIVE', 
    50000.00
)
ON CONFLICT (email) DO UPDATE SET phone = '+8801234567890';

-- 3. Ensure the Merchant has a ledger account with some USD for testing
INSERT INTO ledger_entries (account_id, account_type, entry_type, currency, amount, balance_after, description)
VALUES ('e0a0a0a0-e0a0-4a0a-8a0a-e0a0a0a0a0a0', 'MERCHANT', 'CREDIT', 'USD', 0, 0, 'Initial balance setup');
