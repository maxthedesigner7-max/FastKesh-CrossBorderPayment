-- V36: stop storing API secrets in plaintext.
--
-- merchant_profiles.api_key held every merchant's live secret key next to its
-- SHA-256 hash, and GET /api/admin/merchants returned it to every admin.
-- admin_api_keys.api_key did the same for platform keys. Authentication only
-- ever uses the hash, so the plaintext is removed; a secret is now shown once,
-- in the response that creates or rolls it. Merchants who did not keep their
-- key roll a new one from the portal (API keys). Existing keys keep working.

-- Backfill hash / prefix for any legacy row that only ever had the plaintext
-- (same algorithm as ApiKeyService: lowercase-hex SHA-256; first 16 chars + "...").
UPDATE merchant_profiles
   SET api_key_hash = encode(sha256(convert_to(api_key, 'UTF8')), 'hex')
 WHERE api_key IS NOT NULL AND api_key_hash IS NULL;

UPDATE merchant_profiles
   SET api_key_prefix = CASE WHEN length(api_key) < 16 THEN api_key
                             ELSE substr(api_key, 1, 16) || '...' END
 WHERE api_key IS NOT NULL AND api_key_prefix IS NULL;

UPDATE merchant_profiles SET api_key = NULL WHERE api_key IS NOT NULL;

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns
               WHERE table_name = 'admin_api_keys' AND column_name = 'api_key') THEN
        UPDATE admin_api_keys SET api_key = NULL WHERE api_key IS NOT NULL;
    END IF;
END $$;
