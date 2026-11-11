package com.fastkesh.provider;

import java.math.BigDecimal;

/**
 * bKash tokenized-checkout (PGW). Two impls, chosen by {@code app.provider.bkash.mode}:
 *  - {@code MockBkashClient} — fabricates a payment + a local "pay now" page so the
 *    whole redirect round-trip runs without credentials.
 *  - {@code HttpBkashClient} — the real grant-token / create / execute flow against
 *    the bKash sandbox or production, once credentials are set.
 *
 * FastKesh passes the transaction's own id (platform-unique; a merchant's externalId
 * is unique per merchant only) as {@code merchantInvoiceNumber}; bKash echoes it back
 * on execute, which is how the sighting is matched.
 */
public interface BkashClient {

    /** True when bKash PGW is configured and offered to customers. */
    boolean isEnabled();

    CreateResult createPayment(BigDecimal amount, String currency, String merchantInvoiceNumber, String callbackUrl);

    ExecuteResult executePayment(String paymentId);

    record CreateResult(String paymentId, String bkashUrl) {}

    record ExecuteResult(boolean completed, String trxId, BigDecimal amount,
                         String merchantInvoiceNumber, String rawJson) {}
}
