package com.fastkesh.it;

import com.fastkesh.entity.Transaction;
import com.fastkesh.entity.TransactionState;
import com.fastkesh.entity.WalletSighting;
import com.fastkesh.repository.LedgerEntryRepository;
import com.fastkesh.service.TransactionOrchestrator;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.client.ResourceAccessException;

import java.math.BigDecimal;
import java.net.HttpRetryException;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Who may complete a payment, and how often. Each test pins a hole that used to
 * let a payment complete (crediting the merchant, debiting an agent's float)
 * without the money having arrived — or be credited twice.
 */
class PaymentCompletionGuardsIT extends AbstractPipelineIT {

    @Autowired TransactionOrchestrator orchestrator;
    @Autowired LedgerEntryRepository ledgerRepo;

    private Transaction createPayment(MerchantCtx merchant, String prefix, double usd) {
        String externalId = prefix + "-" + System.nanoTime();
        ResponseEntity<Map> created = rest.exchange(base() + "/api/v1/payments", HttpMethod.POST,
                new HttpEntity<>(Map.of("externalId", externalId, "amount", usd, "targetCurrency", "BDT"),
                        apiKeyAuth(merchant.apiKey())),
                Map.class);
        assertThat(created.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        return txnRepo.findByExternalId(externalId).orElseThrow();
    }

    @Test
    void theOldPublicAgentConfirmLinkCannotCompleteAPayment() {
        MerchantCtx merchant = seedMerchant();
        seedAgent("+8801711000101", new BigDecimal("5000"));
        Transaction txn = createPayment(merchant, "it-public-confirm", 20.00);

        // The checkout token is in every customer's URL. This used to be permitAll.
        int status;
        try {
            status = rest.postForEntity(
                    base() + "/api/agent/confirm/" + txn.getPaymentPageToken(),
                    new HttpEntity<>(Map.of("providerReference", "FAKE")), String.class).getStatusCode().value();
        } catch (ResourceAccessException e) {
            // The JDK client surfaces a 401 challenge on a streamed POST as HttpRetryException.
            assertThat(e.getCause()).isInstanceOf(HttpRetryException.class);
            status = ((HttpRetryException) e.getCause()).responseCode();
        }

        assertThat(status).isIn(401, 403, 404);
        assertThat(txnRepo.findById(txn.getId()).orElseThrow().getState()).isEqualTo(TransactionState.ASSIGNED);
        assertThat(ledgerService.getCurrentBalance(merchant.id().toString(), "USD")).isEqualByComparingTo("0");
    }

    @Test
    void anAgentCannotConfirmAPaymentAssignedToSomeoneElse() {
        MerchantCtx merchant = seedMerchant();
        AgentCtx owner = seedAgent("+8801711000102", new BigDecimal("5000"), "owner-agent@agents.fastkesh.test");
        createLogin("owner-agent@agents.fastkesh.test", "AGENT", "owner-password-123");
        Transaction txn = createPayment(merchant, "it-idor", 20.00);
        assertThat(txn.getAssignedAgentId()).isEqualTo(owner.id());

        // A second agent, registered after the payment was assigned.
        AgentCtx other = seedAgent("+8801711000103", new BigDecimal("5000"), "other-agent@agents.fastkesh.test");
        createLogin("other-agent@agents.fastkesh.test", "AGENT", "other-password-123");
        String otherJwt = login("other-agent@agents.fastkesh.test", "other-password-123", "AGENT");

        ResponseEntity<Map> stolen = rest.exchange(base() + "/api/agent/transactions/" + txn.getId() + "/verify",
                HttpMethod.POST, new HttpEntity<>(Map.of(), bearer(otherJwt)), Map.class);

        assertThat(stolen.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
        assertThat(txnRepo.findById(txn.getId()).orElseThrow().getState()).isEqualTo(TransactionState.ASSIGNED);
        assertThat(ledgerService.getCurrentBalance(owner.id().toString(), "USD")).isEqualByComparingTo("5000");
        assertThat(ledgerService.getCurrentBalance(other.id().toString(), "USD")).isEqualByComparingTo("5000");

        // The assigned agent can.
        String ownerJwt = login("owner-agent@agents.fastkesh.test", "owner-password-123", "AGENT");
        ResponseEntity<Map> ok = rest.exchange(base() + "/api/agent/transactions/" + txn.getId() + "/verify",
                HttpMethod.POST, new HttpEntity<>(Map.of("providerReference", "TRX-OWNER"), bearer(ownerJwt)), Map.class);
        assertThat(ok.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(txnRepo.findById(txn.getId()).orElseThrow().getState()).isEqualTo(TransactionState.COMPLETED);
    }

    @Test
    void anAgentCannotCompleteAnExpiredPayment() {
        MerchantCtx merchant = seedMerchant();
        seedAgent("+8801711000104", new BigDecimal("5000"), "late-agent@agents.fastkesh.test");
        createLogin("late-agent@agents.fastkesh.test", "AGENT", "late-password-1234");
        Transaction txn = createPayment(merchant, "it-expired", 20.00);
        jdbc.update("UPDATE transactions SET state = 'EXPIRED' WHERE id = ?", txn.getId());

        String jwt = login("late-agent@agents.fastkesh.test", "late-password-1234", "AGENT");
        ResponseEntity<Map> res = rest.exchange(base() + "/api/agent/transactions/" + txn.getId() + "/verify",
                HttpMethod.POST, new HttpEntity<>(Map.of(), bearer(jwt)), Map.class);

        assertThat(res.getStatusCode()).isEqualTo(HttpStatus.CONFLICT);
        assertThat(ledgerService.getCurrentBalance(merchant.id().toString(), "USD")).isEqualByComparingTo("0");
    }

    @Test
    void racingCompletersPostTheAtomicSwapExactlyOnce() throws Exception {
        MerchantCtx merchant = seedMerchant();
        AgentCtx agent = seedAgent("+8801711000105", new BigDecimal("5000"));
        Transaction txn = createPayment(merchant, "it-race", 25.00);

        // Every completion path at once: an SMS sighting via the matcher, plus
        // several direct verify calls (agent / admin / provider callback shape).
        WalletSighting sighting = matchingEngine.recordSighting(
                "SMS", "BKASH", agent.phone(), "01710000000", "+8801912345678",
                "TRXRACE" + System.nanoTime(), txn.getLocalAmount(), "race");

        int threads = 6;
        ExecutorService pool = Executors.newFixedThreadPool(threads);
        CountDownLatch start = new CountDownLatch(1);
        List<Future<?>> futures = new ArrayList<>();
        futures.add(pool.submit(() -> { await(start); return safely(() -> matchingEngine.ingestSighting(sighting.getId())); }));
        for (int i = 0; i < threads - 1; i++) {
            futures.add(pool.submit(() -> { await(start); return safely(() -> orchestrator.verifyPayment(txn.getId(), "RACE", "RACE")); }));
        }
        start.countDown();
        for (Future<?> f : futures) f.get(30, TimeUnit.SECONDS);
        pool.shutdown();

        assertThat(txnRepo.findById(txn.getId()).orElseThrow().getState()).isEqualTo(TransactionState.COMPLETED);

        // One swap = 3 entries (+3 commission entries when there is a spread). Never 2 swaps.
        int entries = ledgerRepo.countByTransactionId(txn.getId());
        assertThat(entries).isIn(3, 6);

        BigDecimal credited = ledgerService.getCurrentBalance(merchant.id().toString(), "USD");
        assertThat(credited).isGreaterThan(BigDecimal.ZERO).isLessThanOrEqualTo(new BigDecimal("25"));
        assertThat(ledgerService.getCurrentBalance(agent.id().toString(), "USD"))
                .isGreaterThan(new BigDecimal("4975")); // debited 25 once (+ commission back), not 50
    }

    private static void await(CountDownLatch latch) {
        try { latch.await(); } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
    }

    /** Losers of the race are expected to throw (already completed / stale write) — that's fine. */
    private static Object safely(java.util.concurrent.Callable<?> c) {
        try { return c.call(); } catch (Exception e) { return e; }
    }
}
