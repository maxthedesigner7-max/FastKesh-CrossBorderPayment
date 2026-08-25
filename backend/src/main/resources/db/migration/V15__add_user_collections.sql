CREATE TABLE IF NOT EXISTS deposits (
    id UUID PRIMARY KEY,
    external_id VARCHAR(255) NOT NULL UNIQUE,
    merchant_id UUID NOT NULL,
    merchant_name VARCHAR(255),
    amount DECIMAL(19, 6) NOT NULL,
    fee_rate DECIMAL(5, 2),
    fee_amount DECIMAL(19, 6),
    currency VARCHAR(3) NOT NULL,
    payment_method VARCHAR(50),
    bank_transaction_id VARCHAR(255),
    customer_number VARCHAR(50),
    status VARCHAR(20) NOT NULL,
    created_at TIMESTAMP NOT NULL,
    updated_at TIMESTAMP NOT NULL
);

-- Seed some test data to match the screenshot
INSERT INTO deposits (id, external_id, merchant_id, merchant_name, amount, fee_rate, fee_amount, currency, payment_method, bank_transaction_id, customer_number, status, created_at, updated_at)
VALUES 
('fa789012-3456-4789-8012-345678901234', 'fa78gwnvwm3g', 'ebb86742-47c8-465d-955a-3953ff2989c2', 'Test Merchant', 500.00, 5.50, 27.50, 'BDT', 'bkash', 'DDU1OIS8HL', '01346507671', 'COMPLETED', NOW() - INTERVAL '5 minutes', NOW()),
('01234567-89ab-cdef-0123-456789abcdef', 'dwlb37wvbz0s', 'ebb86742-47c8-465d-955a-3953ff2989c2', 'Test Merchant', 1100.00, 7.00, 77.00, 'BDT', 'bkash', NULL, '01708428879', 'INIT', NOW() - INTERVAL '10 minutes', NOW()),
('abcdef01-2345-6789-abcd-ef0123456789', 'yetoe92jumge', 'ebb86742-47c8-465d-955a-3953ff2989c2', 'Test Merchant', 500.00, 5.50, 27.50, 'BDT', 'bkash', NULL, '01879436176', 'FAILED', NOW() - INTERVAL '15 minutes', NOW());
