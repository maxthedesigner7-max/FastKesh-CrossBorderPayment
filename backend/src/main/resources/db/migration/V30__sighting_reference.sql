-- V30: wallet_sightings.reference — for the official-API rail (bKash PGW / Nagad PG)
--      the provider echoes back our merchantInvoiceNumber (the FastKesh externalId),
--      so a sighting can be matched by reference directly, no amount guessing.

ALTER TABLE wallet_sightings ADD COLUMN IF NOT EXISTS reference VARCHAR(128);

CREATE INDEX IF NOT EXISTS idx_wallet_sightings_reference ON wallet_sightings (reference);
