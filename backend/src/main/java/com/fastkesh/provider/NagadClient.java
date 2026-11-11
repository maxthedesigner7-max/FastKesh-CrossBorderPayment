package com.fastkesh.provider;

import java.math.BigDecimal;

/**
 * Nagad Payment Gateway (Dynamic Financial Service checkout). Same three-step
 * shape as {@link BkashClient}, in Nagad's vocabulary: <em>initialize</em> +
 * <em>complete</em> produce a hosted-payment URL to redirect the customer to,
 * then <em>verify</em> confirms the result after Nagad calls back.
 *
 * <p>Two impls, chosen by {@code app.provider.nagad.mode}:
 * <ul>
 *   <li>{@code MockNagadClient} — fabricates a payment reference + a local
 *       "pay now" page so the whole redirect round-trip runs without credentials.</li>
 *   <li>{@code HttpNagadClient} — the real RSA-signed initialize / complete /
 *       verify flow against the Nagad sandbox or production, once keys are set.</li>
 * </ul>
 *
 * FastKesh passes the transaction's own id (platform-unique; a merchant's externalId
 * is unique per merchant only) as the Nagad {@code orderId}; Nagad echoes it back on
 * verify, which is how the sighting is matched.
 */
public interface NagadClient {

    /** True when Nagad PG is configured and offered to customers. */
    boolean isEnabled();

    /**
     * Initialize + complete a payment.
     * @return the Nagad payment reference and the hosted-checkout URL to send the customer to.
     */
    CreateResult createPayment(BigDecimal amount, String currency, String orderId, String callbackUrl);

    /** Verify a payment after the Nagad callback. */
    VerifyResult verifyPayment(String paymentReferenceId);

    record CreateResult(String paymentReferenceId, String nagadUrl) {}

    record VerifyResult(boolean completed, String trxId, BigDecimal amount,
                        String orderId, String rawJson) {}
}
