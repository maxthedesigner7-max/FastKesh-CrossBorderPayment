-- V39: a payment's externalId is the merchant's own reference — unique per
-- merchant, not across the platform.
--
-- With a platform-wide UNIQUE (external_id), a merchant reusing an order id that
-- another merchant had used was handed the other merchant's payment (and its
-- checkout URL) by the idempotency lookup, and could never create its own.

-- Drop whatever single-column unique constraint guards external_id (V1 named it
-- transactions_external_id_key; an entity-generated schema names it differently).
DO $$
DECLARE c record;
BEGIN
    FOR c IN
        SELECT con.conname
          FROM pg_constraint con
         WHERE con.conrelid = 'transactions'::regclass
           AND con.contype = 'u'
           AND con.conkey = ARRAY[(SELECT a.attnum FROM pg_attribute a
                                    WHERE a.attrelid = 'transactions'::regclass
                                      AND a.attname = 'external_id')]
    LOOP
        EXECUTE format('ALTER TABLE transactions DROP CONSTRAINT %I', c.conname);
    END LOOP;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS ux_transactions_merchant_external
    ON transactions (merchant_id, external_id);

-- idx_transactions_external (non-unique, external_id) stays: official-rail
-- callbacks for payments started before this release still look up by it.
