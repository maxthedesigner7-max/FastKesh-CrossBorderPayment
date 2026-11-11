package com.fastkesh.provider;

import java.math.BigDecimal;

/**
 * Rocket (Dutch-Bangla Bank Mobile Banking) merchant checkout. Same three-step
 * shape as {@link BkashClient} / {@link NagadClient}: <em>create</em> produces a
 * hosted-payment URL to redirect the customer to, then <em>verify</em> confirms
 * the result after Rocket calls back.
 *
 * <p>Two impls, chosen by {@code app.provider.rocket.mode}:
 * <ul>
 *   <li>{@code MockRocketClient} — fabricates a reference + a local "pay now"
 *       page so the whole redirect round-trip runs without credentials.</li>
 *   <li>{@code HttpRocketClient} — the real signed create / verify flow against
 *       the DBBL Rocket sandbox or production, once credentials are set.</li>
 * </ul>
 *
 * FastKesh passes the transaction's own id (platform-unique; a merchant's externalId
 * is unique per merchant only) as the Rocket {@code orderId}; Rocket echoes it back
 * on verify, which is how the sighting is matched.
 */
public interface RocketClient {

    /** True when Rocket PG is configured and offered to customers. */
    boolean isEnabled();

    /**
     * Create a payment.
     * @return the Rocket reference and the hosted-checkout URL to send the customer to.
     */
    CreateResult createPayment(BigDecimal amount, String currency, String orderId, String callbackUrl);

    /** Verify a payment after the Rocket callback. */
    VerifyResult verifyPayment(String reference);

    record CreateResult(String reference, String rocketUrl) {}

    record VerifyResult(boolean completed, String trxId, BigDecimal amount,
                        String orderId, String rawJson) {}
}
