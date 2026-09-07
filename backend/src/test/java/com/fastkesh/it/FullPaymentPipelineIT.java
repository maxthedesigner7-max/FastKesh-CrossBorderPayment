package com.fastkesh.it;

import com.fastkesh.entity.PayoutRequest;
import com.fastkesh.entity.PayoutStatus;
import com.fastkesh.entity.SightingStatus;
import com.fastkesh.entity.Transaction;
import com.fastkesh.entity.TransactionState;
import com.fastkesh.entity.WalletSighting;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.awaitility.Awaitility.await;

/**
 * End-to-end money path over real HTTP + a real Postgres/Redis-backed context:
 * merchant creates a payment → a wallet sighting matches it → the swap completes
 * and the merchant's USD balance is credited → the merchant withdraws part of it
 * as USDT → the settlement broadcasts and confirms → both webhooks fire, signed.
 *
 * <p>Also pins the two fraud guards at the integration level: an official-rail
 * sighting for the wrong amount must not complete, and the customer's "I've paid"
 * claim alone must never credit the merchant.
 */
class FullPaymentPipelineIT extends AbstractPipelineIT {

    private static final String TRON_ADDR = "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t"; // format-valid TRC20

    @Test
    void paymentMatchesSettlesAndPaysOut() {
        MerchantCtx merchant = seedMerchant();
        AgentCtx agent = seedAgent("+8801711000001", new BigDecimal("5000"));

        // 1 — merchant creates a payment
        String externalId = "it-pay-" + System.nanoTime();
        ResponseEntity<Map> created = rest.exchange(
                base() + "/api/v1/payments", org.springframework.http.HttpMethod.POST,
                new HttpEntity<>(Map.of("externalId", externalId, "amount", 25.00, "targetCurrency", "BDT"),
                        apiKeyAuth(merchant.apiKey())),
                Map.class);
        assertThat(created.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        assertThat(created.getBody().get("state")).isEqualTo("ASSIGNED");

        Transaction txn = txnRepo.findByExternalId(externalId).orElseThrow();
        assertThat(txn.getAssignedAgentId()).isEqualTo(agent.id());

        // 2 — the agent's SMS lands as a wallet sighting for the exact local amount
        WalletSighting sighting = matchingEngine.recordSighting(
                "SMS", "BKASH", agent.phone(), "01710000000", "+8801912345678",
                "TRX" + System.nanoTime(), txn.getLocalAmount(),
                "You have received Tk " + txn.getLocalAmount() + " from 01912345678. TrxID X.");
        boolean matched = matchingEngine.ingestSighting(sighting.getId());

        // 3 — the swap completes and the merchant is credited
        assertThat(matched).isTrue();
        assertThat(txnRepo.findByExternalId(externalId).orElseThrow().getState())
                .isEqualTo(TransactionState.COMPLETED);
        assertThat(sightingRepo.findById(sighting.getId()).orElseThrow().getStatus())
                .isEqualTo(SightingStatus.MATCHED);

        BigDecimal merchantUsd = ledgerService.getCurrentBalance(merchant.id().toString(), "USD");
        assertThat(merchantUsd).isGreaterThan(BigDecimal.ZERO).isLessThanOrEqualTo(new BigDecimal("25"));

        // 4 — merchant withdraws part of the balance as USDT (auto-approved, < 200)
        ResponseEntity<Map> settle = rest.exchange(
                base() + "/api/v1/settlements", org.springframework.http.HttpMethod.POST,
                new HttpEntity<>(Map.of("amount", 15.00, "address", TRON_ADDR), apiKeyAuth(merchant.apiKey())),
                Map.class);
        assertThat(settle.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        assertThat(settle.getBody().get("status")).isEqualTo("APPROVED");
        UUID payoutId = UUID.fromString((String) settle.getBody().get("id"));

        // reserve debited the balance
        assertThat(ledgerService.getCurrentBalance(merchant.id().toString(), "USD"))
                .isEqualByComparingTo(merchantUsd.subtract(new BigDecimal("15.00")));

        // 5 — broadcast + confirm (drive directly; the jobs would also do this on a timer)
        payoutService.broadcast(payoutId);
        PayoutRequest submitted = payoutService.load(payoutId);
        assertThat(submitted.getStatus()).isEqualTo(PayoutStatus.SUBMITTED);
        assertThat(submitted.getTxHash()).isNotBlank();

        payoutService.confirm(payoutId);
        assertThat(payoutService.load(payoutId).getStatus()).isEqualTo(PayoutStatus.CONFIRMED);

        // 6 — both webhooks are delivered and correctly signed
        await().atMost(Duration.ofSeconds(15)).untilAsserted(() -> {
            webhookRetryService.processRetries(); // scheduled runs every 60s; force it now
            assertThat(webhookSink.hits())
                    .anySatisfy(h -> assertThat(h.body()).contains("\"event\":\"payment.succeeded\""))
                    .anySatisfy(h -> assertThat(h.body()).contains("\"event\":\"payout.completed\""));
        });

        WebhookSink.Hit paymentHook = webhookSink.hits().stream()
                .filter(h -> h.body().contains("\"event\":\"payment.succeeded\""))
                .findFirst().orElseThrow();
        assertThat(paymentHook.body()).contains(externalId);
        assertThat(paymentHook.signature())
                .isEqualTo(hmacHex(paymentHook.timestamp() + "." + paymentHook.body(), merchant.webhookSecret()));
    }

    @Test
    void officialRailSightingWithWrongAmountDoesNotComplete() {
        MerchantCtx merchant = seedMerchant();
        seedAgent("+8801711000002", new BigDecimal("5000"));

        String externalId = "it-f1-" + System.nanoTime();
        ResponseEntity<Map> created = rest.exchange(
                base() + "/api/v1/payments", org.springframework.http.HttpMethod.POST,
                new HttpEntity<>(Map.of("externalId", externalId, "amount", 40.00, "targetCurrency", "BDT"),
                        apiKeyAuth(merchant.apiKey())),
                Map.class);
        assertThat(created.getStatusCode()).isEqualTo(HttpStatus.CREATED);

        // provider echoed our reference, but the amount it processed is nowhere near what we asked
        WalletSighting sighting = matchingEngine.recordSighting(
                "BKASH_API", "BKASH", null, null, null,
                "BK" + System.nanoTime(), new BigDecimal("1.00"),
                "{\"amount\":\"1.00\"}", externalId);
        boolean matched = matchingEngine.ingestSighting(sighting.getId());

        assertThat(matched).isFalse();
        assertThat(txnRepo.findByExternalId(externalId).orElseThrow().getState())
                .isIn(TransactionState.ASSIGNED, TransactionState.PENDING_MATCH);
        assertThat(sightingRepo.findById(sighting.getId()).orElseThrow().getStatus())
                .isEqualTo(SightingStatus.UNMATCHED);
        assertThat(ledgerService.getCurrentBalance(merchant.id().toString(), "USD"))
                .isEqualByComparingTo("0");
    }

    @Test
    void customerConfirmationAloneNeverCreditsTheMerchant() {
        MerchantCtx merchant = seedMerchant();
        seedAgent("+8801711000003", new BigDecimal("5000"));

        String externalId = "it-claim-" + System.nanoTime();
        rest.exchange(base() + "/api/v1/payments", org.springframework.http.HttpMethod.POST,
                new HttpEntity<>(Map.of("externalId", externalId, "amount", 30.00, "targetCurrency", "BDT"),
                        apiKeyAuth(merchant.apiKey())),
                Map.class);
        String token = txnRepo.findByExternalId(externalId).orElseThrow().getPaymentPageToken();

        // customer clicks "I've paid" with a made-up trx id — no sighting exists
        ResponseEntity<Map> confirm = rest.postForEntity(
                base() + "/api/pay/" + token + "/confirm",
                new HttpEntity<>(Map.of("trxId", "MADEUP-" + System.nanoTime())), Map.class);

        assertThat(confirm.getStatusCode().is2xxSuccessful()).isTrue();
        assertThat(confirm.getBody().get("status")).isEqualTo("pending");
        assertThat(txnRepo.findByExternalId(externalId).orElseThrow().getState())
                .isEqualTo(TransactionState.PENDING_MATCH);
        assertThat(ledgerService.getCurrentBalance(merchant.id().toString(), "USD"))
                .isEqualByComparingTo("0");
    }

    // ── helpers ────────────────────────────────────────────────────────────

    private static String hmacHex(String data, String secret) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            byte[] raw = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
            StringBuilder sb = new StringBuilder(raw.length * 2);
            for (byte b : raw) sb.append(String.format("%02x", b));
            return sb.toString();
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }
}
