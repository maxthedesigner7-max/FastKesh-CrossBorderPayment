-- V27: widen webhook_deliveries.status.
--
-- The delivery engine (WebhookRetryService) writes 'RETRYING' when a delivery is
-- queued and 'DELIVERED' on success, but the original CHECK only allowed
-- (PENDING, SENT, FAILED, EXHAUSTED). Every insert therefore failed the check,
-- so no webhook was ever queued (it went unnoticed because the seed merchant had
-- no webhook URL, and notifyMerchant returns early in that case).
--
-- Align the constraint to the values the engine actually uses.

ALTER TABLE webhook_deliveries DROP CONSTRAINT IF EXISTS webhook_deliveries_status_check;

ALTER TABLE webhook_deliveries
    ADD CONSTRAINT webhook_deliveries_status_check
    CHECK (status IN ('PENDING', 'SENT', 'DELIVERED', 'RETRYING', 'FAILED', 'EXHAUSTED'));
