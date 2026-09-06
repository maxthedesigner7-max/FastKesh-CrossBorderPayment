-- V31: agent_devices — per-agent bearer tokens for the SMS-forwarder app.
-- The app sends `X-Agent-Token: <plaintext>`; we store only its SHA-256 hex.
-- Replaces the shared X-Internal-Secret + spoofable body `agentPhone` for Rail 2.

CREATE TABLE IF NOT EXISTS agent_devices (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    agent_id     UUID          NOT NULL,
    token_hash   VARCHAR(64)   NOT NULL UNIQUE,      -- sha256 hex of the plaintext token
    label        VARCHAR(120),
    revoked      BOOLEAN       NOT NULL DEFAULT FALSE,
    last_seen_at TIMESTAMP,
    created_at   TIMESTAMP     NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_agent_devices_agent ON agent_devices (agent_id);
CREATE INDEX IF NOT EXISTS idx_agent_devices_active ON agent_devices (agent_id) WHERE revoked = FALSE;
