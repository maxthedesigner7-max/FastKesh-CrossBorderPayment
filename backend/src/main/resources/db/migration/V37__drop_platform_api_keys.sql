-- V37: remove the platform ("admin") API keys feature.
--
-- These keys were created and revoked in the admin console but no endpoint ever
-- checked them, so they granted nothing while looking like access control — and
-- the table stored key material. Merchant API keys (which authenticate
-- /api/v1/**) and the internal SMS-gateway secret are unaffected.
DROP TABLE IF EXISTS admin_api_keys;
