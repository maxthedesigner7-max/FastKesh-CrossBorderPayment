-- V34: optimistic-lock version on transactions.
--
-- Several completers can race on one payment (matcher sweep, agent confirm,
-- admin force-complete, provider callback, the expiry job). They already take a
-- row lock, but a caller that read the row earlier in the same persistence
-- context can still hold a stale copy. The version column makes such a write
-- fail (and roll back its ledger rows) instead of posting a second atomic swap.
ALTER TABLE transactions ADD COLUMN IF NOT EXISTS version BIGINT NOT NULL DEFAULT 0;
