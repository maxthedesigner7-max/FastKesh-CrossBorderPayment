-- V28: crypto settlement — merchants withdraw their USD balance as USDT (TRC20).
--      Self-custody: a capped hot wallet auto-services small settlements; larger
--      ones need admin approval and a manual hot<-cold top-up.

CREATE TABLE IF NOT EXISTS merchant_settlement_config (
    merchant_id          UUID PRIMARY KEY REFERENCES merchant_profiles(id) ON DELETE CASCADE,
    settlement_currency  VARCHAR(10)   NOT NULL DEFAULT 'USDT',
    network              VARCHAR(20)   NOT NULL DEFAULT 'TRON',
    payout_address       VARCHAR(64),                              -- merchant's TRC20 address (T...)
    min_payout_usd       NUMERIC(19,6) NOT NULL DEFAULT 10,
    auto_payout_enabled  BOOLEAN       NOT NULL DEFAULT FALSE,     -- future: sweep on each completed swap
    created_at           TIMESTAMP     NOT NULL DEFAULT now(),
    updated_at           TIMESTAMP     NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS payout_requests (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    merchant_id       UUID          NOT NULL REFERENCES merchant_profiles(id),
    amount_usd        NUMERIC(19,6) NOT NULL,                      -- debited from the merchant USD ledger (reserve)
    amount_token      NUMERIC(19,6) NOT NULL,                      -- USDT to send (1:1 with USD for now)
    network           VARCHAR(20)   NOT NULL DEFAULT 'TRON',
    to_address        VARCHAR(64)   NOT NULL,
    status            VARCHAR(20)   NOT NULL DEFAULT 'REQUESTED',  -- REQUESTED|APPROVED|SUBMITTED|CONFIRMED|FAILED|REJECTED
    tx_hash           VARCHAR(80),
    confirmations     INT           NOT NULL DEFAULT 0,
    idempotency_key   VARCHAR(80),
    approved_by       VARCHAR(255),
    failure_reason    TEXT,
    requested_at      TIMESTAMP     NOT NULL DEFAULT now(),
    approved_at       TIMESTAMP,
    broadcast_at      TIMESTAMP,
    confirmed_at      TIMESTAMP,
    created_at        TIMESTAMP     NOT NULL DEFAULT now(),
    updated_at        TIMESTAMP     NOT NULL DEFAULT now(),
    CONSTRAINT payout_requests_status_check
        CHECK (status IN ('REQUESTED','APPROVED','SUBMITTED','CONFIRMED','FAILED','REJECTED'))
);

-- One request per merchant idempotency key.
CREATE UNIQUE INDEX IF NOT EXISTS ux_payout_requests_idem
    ON payout_requests (merchant_id, idempotency_key) WHERE idempotency_key IS NOT NULL;

-- The broadcast / confirm jobs scan by status.
CREATE INDEX IF NOT EXISTS idx_payout_requests_status ON payout_requests (status);
CREATE INDEX IF NOT EXISTS idx_payout_requests_merchant ON payout_requests (merchant_id, created_at DESC);
