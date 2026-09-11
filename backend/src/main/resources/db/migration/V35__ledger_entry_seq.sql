-- V35: a database-assigned insertion order for ledger entries.
--
-- An account's balance is the balance_after of its latest entry. "Latest" was
-- ORDER BY created_at alone, and two entries for the same account in one atomic
-- swap (principal debit, then commission credit) can share a timestamp — the
-- tie was broken arbitrarily. seq is a strictly increasing tie-breaker, and the
-- total order the ledger-integrity check walks. Existing rows are numbered in
-- physical (= insertion, the table is append-only) order.
ALTER TABLE ledger_entries ADD COLUMN IF NOT EXISTS seq BIGSERIAL;

CREATE INDEX IF NOT EXISTS idx_ledger_account_ccy_order
    ON ledger_entries (account_id, currency, created_at DESC, seq DESC);
