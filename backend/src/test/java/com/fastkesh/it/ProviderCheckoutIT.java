package com.fastkesh.it;

import com.fastkesh.entity.Transaction;
import com.fastkesh.entity.TransactionState;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import java.math.BigDecimal;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * The official-rail (bKash / Nagad / Rocket) checkout. In this context bKash is
 * enabled in mock mode; Nagad and Rocket are not enabled.
 *
 * <ul>
 *   <li>The mock "pay now" page used to write its {@code callback} query parameter
 *       and the reference into the HTML unescaped — reflected XSS on the payment
 *       origin — and was served for every rail, enabled or not.</li>
 *   <li>The rail was given the merchant's externalId as its invoice, and matched
 *       the payment back by it — ambiguous now that two merchants may share one.</li>
 * </ul>
 */
class ProviderCheckoutIT extends AbstractPipelineIT {

    @Test
    void theMockCheckoutPageOnlyEverLinksBackToFastKesh() {
        String injected = "\"><script>alert(1)</script>";
        ResponseEntity<String> page = rest.getForEntity(base() + "/api/pay/bkash/mock/MOCK-abc123?callback={cb}",
                String.class, injected);

        assertThat(page.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(page.getBody())
                .doesNotContain("<script")
                .doesNotContain("alert(1)")
                .contains("/api/pay/bkash/callback?paymentID=MOCK-abc123&amp;status=success");
        assertThat(page.getHeaders().getFirst("Content-Security-Policy")).contains("default-src 'none'");

        // A reference unlike the ones the mock mints is refused, not echoed.
        assertThat(rest.getForEntity(base() + "/api/pay/bkash/mock/{ref}", String.class, "x\"><b>")
                .getStatusCode().value()).isEqualTo(404);
        // Rails that are switched off don't serve a page at all.
        assertThat(rest.getForEntity(base() + "/api/pay/nagad/mock/MOCKNGD-abc", String.class)
                .getStatusCode().value()).isEqualTo(404);
        assertThat(rest.getForEntity(base() + "/api/pay/rocket/mock/MOCKRKT-abc", String.class)
                .getStatusCode().value()).isEqualTo(404);
    }

    @Test
    void anOfficialRailPaymentCompletesForTheRightMerchantWhenOrderIdsCollide() {
        seedAgent("+8801711000701", new BigDecimal("5000"));
        MerchantCtx a = seedMerchant();
        MerchantCtx b = seedMerchant();
        Transaction paymentA = create(a, "order-77", 30.00);
        Transaction paymentB = create(b, "order-77", 30.00);

        // B's customer pays with bKash: create -> provider page -> approve -> callback.
        ResponseEntity<Map> started = rest.postForEntity(
                base() + "/api/pay/" + paymentB.getPaymentPageToken() + "/bkash/create", null, Map.class);
        assertThat(started.getStatusCode()).isEqualTo(HttpStatus.OK);
        String providerPaymentId = (String) started.getBody().get("paymentId");

        ResponseEntity<String> callback = rest.getForEntity(
                base() + "/api/pay/bkash/callback?paymentID={id}&status=success", String.class, providerPaymentId);

        assertThat(callback.getStatusCode().value()).isEqualTo(302);
        assertThat(callback.getHeaders().getLocation().toString())
                .endsWith("/pay/" + paymentB.getPaymentPageToken() + "?bkash=success");
        assertThat(txnRepo.findById(paymentB.getId()).orElseThrow().getState()).isEqualTo(TransactionState.COMPLETED);
        assertThat(txnRepo.findById(paymentA.getId()).orElseThrow().getState()).isEqualTo(TransactionState.ASSIGNED);
        assertThat(ledgerService.getLedgerBalance(b.id().toString(), "USD")).isPositive();
        assertThat(ledgerService.getLedgerBalance(a.id().toString(), "USD")).isEqualByComparingTo("0");
    }

    private Transaction create(MerchantCtx merchant, String externalId, double usd) {
        ResponseEntity<Map> created = rest.exchange(base() + "/api/v1/payments", HttpMethod.POST,
                new HttpEntity<>(Map.of("externalId", externalId, "amount", usd, "targetCurrency", "BDT"),
                        apiKeyAuth(merchant.apiKey())), Map.class);
        assertThat(created.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        return txnRepo.findById(UUID.fromString((String) created.getBody().get("paymentId"))).orElseThrow();
    }
}
