-- V26: wallet_sightings — a unified log of every inbound payment event
--      (agent SMS forwarder, and later the official bKash/Nagad/Rocket callbacks),
--      matched to a transaction or not. This is the substrate the MatchingEngine
--      runs on so that a payment sighted before the customer confirms is never lost.

CREATE TABLE IF NOT EXISTS wallet_sightings (
    id                     UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    source                 VARCHAR(20)   NOT NULL,                    -- SMS | BKASH_API | NAGAD_API | ROCKET_API | MANUAL
    provider               VARCHAR(20)   NOT NULL,                    -- BKASH | NAGAD | ROCKET
    agent_id               UUID,                                      -- reporting agent/device; NULL on the official-API rail
    wallet_identifier      VARCHAR(64),                               -- destination number/account the money landed in
    sender                 VARCHAR(64),                               -- payer number where the event carries it
    trx_id                 VARCHAR(64)   NOT NULL,                     -- provider transaction id
    amount                 NUMERIC(19,6) NOT NULL,                    -- local amount (BDT)
    currency               VARCHAR(3)    NOT NULL DEFAULT 'BDT',
    raw_message            TEXT,
    status                 VARCHAR(20)   NOT NULL DEFAULT 'UNMATCHED', -- UNMATCHED | MATCHED | IGNORED | DUPLICATE
    matched_transaction_id UUID,
    sighted_at             TIMESTAMP     NOT NULL DEFAULT now(),
    matched_at             TIMESTAMP,
    created_at             TIMESTAMP     NOT NULL DEFAULT now()
);

-- One row per (provider, trx_id): re-posts of the same SMS / duplicate callbacks are idempotent.
CREATE UNIQUE INDEX IF NOT EXISTS ux_wallet_sightings_provider_trx
    ON wallet_sightings (provider, trx_id);

-- The 10s sweep only scans UNMATCHED rows.
CREATE INDEX IF NOT EXISTS idx_wallet_sightings_unmatched
    ON wallet_sightings (sighted_at) WHERE status = 'UNMATCHED';

CREATE INDEX IF NOT EXISTS idx_wallet_sightings_agent  ON wallet_sightings (agent_id);
CREATE INDEX IF NOT EXISTS idx_wallet_sightings_amount ON wallet_sightings (amount);
CREATE INDEX IF NOT EXISTS idx_wallet_sightings_matched_txn
    ON wallet_sightings (matched_transaction_id);

-- The matcher looks up transactions that are still open for a match.
CREATE INDEX IF NOT EXISTS idx_transactions_open_for_match
    ON transactions (assigned_agent_id, local_amount)
    WHERE state IN ('ASSIGNED', 'PENDING_MATCH');
