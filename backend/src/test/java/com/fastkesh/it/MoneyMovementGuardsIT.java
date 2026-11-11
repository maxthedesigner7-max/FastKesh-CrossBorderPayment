package com.fastkesh.it;

import com.fastkesh.entity.AccountType;
import com.fastkesh.entity.AgentWithdrawal;
import com.fastkesh.entity.LedgerEntry;
import com.fastkesh.entity.LedgerEntryType;
import com.fastkesh.entity.PayoutRequest;
import com.fastkesh.entity.PayoutStatus;
import com.fastkesh.entity.Transaction;
import com.fastkesh.entity.TransactionState;
import com.fastkesh.repository.AgentWithdrawalRepository;
import com.fastkesh.repository.LedgerEntryRepository;
import com.fastkesh.service.LedgerIntegrityService;
import com.fastkesh.service.TransactionOrchestrator;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Money can't be spent twice or promised twice. Each test reproduces a race or a
 * bypass that used to overdraw an account or skip a control, and fails on the
 * code before the fix:
 * <ul>
 *   <li>concurrent settlement requests each passed a cached balance check
 *       (8 × $150 against $150 left the merchant at −$1,050);</li>
 *   <li>splitting a settlement into small ones skipped review entirely;</li>
 *   <li>an agent's float was never reserved — $100 of float took five $100
 *       payments and ended at −$399.70;</li>
 *   <li>concurrent swaps chained the PLATFORM account from the same balance and
 *       lost each other's fees;</li>
 *   <li>an admin reject and the broadcast job could both act on one payout.</li>
 * </ul>
 */
class MoneyMovementGuardsIT extends AbstractPipelineIT {

    private static final String TRON_ADDR = "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t";

    @Autowired TransactionOrchestrator orchestrator;
    @Autowired LedgerEntryRepository ledgerRepo;
    @Autowired LedgerIntegrityService integrity;
    @Autowired AgentWithdrawalRepository agentWithdrawalRepo;

    private ResponseEntity<Map> createPayment(MerchantCtx merchant, String externalId, double usd) {
        return rest.exchange(base() + "/api/v1/payments", HttpMethod.POST,
                new HttpEntity<>(Map.of("externalId", externalId, "amount", usd, "targetCurrency", "BDT"),
                        apiKeyAuth(merchant.apiKey())), Map.class);
    }

    private Transaction txn(ResponseEntity<Map> created) {
        assertThat(created.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        return txnRepo.findById(UUID.fromString((String) created.getBody().get("paymentId"))).orElseThrow();
    }

    private ResponseEntity<Map> settle(MerchantCtx merchant, double usd) {
        return rest.exchange(base() + "/api/v1/settlements", HttpMethod.POST,
                new HttpEntity<>(Map.of("amount", usd, "address", TRON_ADDR), apiKeyAuth(merchant.apiKey())), Map.class);
    }

    private void fund(MerchantCtx merchant, String usd) {
        ledgerService.postManualEntry(merchant.id().toString(), "USD", new BigDecimal(usd),
                LedgerEntryType.CREDIT, AccountType.MERCHANT, "IT merchant funds");
    }

    private BigDecimal ledgerBalance(Object account, String ccy) {
        return ledgerService.getLedgerBalance(account.toString(), ccy);
    }

    private String superAdmin() {
        createLogin("money-admin@fastkesh.test", "SUPER_ADMIN", "money-admin-pw-1");
        return login("money-admin@fastkesh.test", "money-admin-pw-1", "SUPER_ADMIN");
    }

    /** Run {@code n} copies of {@code task} released at the same instant; results in submission order. */
    private static <T> List<T> concurrently(int n, Callable<T> task) throws Exception {
        ExecutorService pool = Executors.newFixedThreadPool(n);
        CountDownLatch start = new CountDownLatch(1);
        List<Future<T>> futures = new ArrayList<>();
        for (int i = 0; i < n; i++) {
            futures.add(pool.submit(() -> {
                start.await();
                return task.call();
            }));
        }
        start.countDown();
        List<T> results = new ArrayList<>();
        for (Future<T> f : futures) results.add(f.get(60, TimeUnit.SECONDS));
        pool.shutdown();
        return results;
    }

    // ── merchant balance ────────────────────────────────────────────────────

    @Test
    void concurrentSettlementRequestsCannotOverdrawTheBalance() throws Exception {
        MerchantCtx merchant = seedMerchant();
        fund(merchant, "150");

        List<Integer> codes = concurrently(8, () -> settle(merchant, 150).getStatusCode().value());

        assertThat(codes).containsOnly(201, 400);
        assertThat(codes.stream().filter(c -> c == 201).count()).isEqualTo(1);
        assertThat(payoutRepo.findByMerchantIdOrderByCreatedAtDesc(merchant.id())).hasSize(1);
        assertThat(ledgerBalance(merchant.id(), "USD")).isEqualByComparingTo("0");
        assertThat(ledgerRepo.findByAccountIdAndCurrencyOrderByCreatedAtDescSeqDesc(merchant.id().toString(), "USD"))
                .allSatisfy(e -> assertThat(e.getBalanceAfter()).isGreaterThanOrEqualTo(BigDecimal.ZERO));
    }

    @Test
    void autoApprovalStopsAtTheDailyAllowance() {
        MerchantCtx merchant = seedMerchant();
        fund(merchant, "1000");

        // Each is under the $200 per-request threshold; together they exceed the
        // $200 a merchant may have auto-approved in 24 hours.
        ResponseEntity<Map> first = settle(merchant, 150);
        ResponseEntity<Map> second = settle(merchant, 100);

        assertThat(first.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        assertThat(first.getBody().get("status")).isEqualTo("APPROVED");
        assertThat(second.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        assertThat(second.getBody().get("status")).isEqualTo("REQUESTED");
    }

    // ── agent float ─────────────────────────────────────────────────────────

    @Test
    void anAgentIsNeverPromisedMoreFloatThanItHolds() {
        MerchantCtx merchant = seedMerchant();
        AgentCtx agent = seedAgent("+8801711000501", new BigDecimal("100"));

        List<Object> states = new ArrayList<>();
        for (int i = 0; i < 3; i++) {
            states.add(createPayment(merchant, "float-" + i + "-" + System.nanoTime(), 40.00).getBody().get("state"));
        }

        // $100 of float covers two $40 payments, not three.
        assertThat(states).containsExactly("ASSIGNED", "ASSIGNED", "INIT");
        assertThat(txnRepo.floatHeldByAgent(agent.id())).isEqualByComparingTo("80");
    }

    @Test
    void paymentsCreatedAtTheSameMomentCannotOverCommitAnAgent() throws Exception {
        MerchantCtx merchant = seedMerchant();
        AgentCtx agent = seedAgent("+8801711000502", new BigDecimal("100"));

        List<Object> states = concurrently(6, () ->
                createPayment(merchant, "burst-" + UUID.randomUUID(), 40.00).getBody().get("state"));

        assertThat(states.stream().filter("ASSIGNED"::equals).count()).isEqualTo(2);
        assertThat(txnRepo.floatHeldByAgent(agent.id())).isEqualByComparingTo("80");
    }

    @Test
    void completingAnExpiredPaymentCannotSpendFloatPromisedToAnother() {
        MerchantCtx merchant = seedMerchant();
        AgentCtx agent = seedAgent("+8801711000503", new BigDecimal("100"));
        Transaction late = txn(createPayment(merchant, "late-" + System.nanoTime(), 60.00));
        jdbc.update("UPDATE transactions SET state = 'EXPIRED' WHERE id = ?", late.getId());

        // The expired payment let go of its float, so the next one is promised it.
        Transaction live = txn(createPayment(merchant, "live-" + System.nanoTime(), 60.00));
        assertThat(live.getAssignedAgentId()).isEqualTo(agent.id());

        // Force-completing the late one now would spend the live one's float.
        ResponseEntity<Map> forced = rest.exchange(base() + "/api/admin/transactions/" + late.getId() + "/complete",
                HttpMethod.POST, new HttpEntity<>(bearer(superAdmin())), Map.class);
        assertThat(forced.getStatusCode()).isEqualTo(HttpStatus.CONFLICT);
        assertThat(String.valueOf(forced.getBody().get("message"))).contains("Agent float cannot cover");
        assertThat(ledgerRepo.countByTransactionId(late.getId())).isZero();
        assertThat(txnRepo.findById(late.getId()).orElseThrow().getState()).isEqualTo(TransactionState.EXPIRED);

        // The live payment still completes against the float it was promised.
        orchestrator.verifyPayment(live.getId(), "TRX-LIVE", "IT");
        assertThat(txnRepo.findById(live.getId()).orElseThrow().getState()).isEqualTo(TransactionState.COMPLETED);
        assertThat(ledgerBalance(agent.id(), "USD")).isGreaterThanOrEqualTo(BigDecimal.ZERO);
    }

    @Test
    void floatBackingOpenPaymentsCannotBeWithdrawn() {
        MerchantCtx merchant = seedMerchant();
        AgentCtx agent = seedAgent("+8801711000504", new BigDecimal("100"));
        txn(createPayment(merchant, "held-" + System.nanoTime(), 70.00)); // holds $70

        AgentWithdrawal w = new AgentWithdrawal();
        w.setAgentId(agent.id());
        w.setAgentName("IT Agent");
        w.setAmount(new BigDecimal("50"));
        w.setCurrency("USD");
        w.setPayoutMethod("BANK");
        w.setAccountDetails("IT bank 123");
        UUID withdrawalId = agentWithdrawalRepo.save(w).getId();

        ResponseEntity<Map> approve = rest.exchange(base() + "/api/admin/finance/agent-withdrawals/" + withdrawalId + "/approve",
                HttpMethod.POST, new HttpEntity<>(Map.of(), bearer(superAdmin())), Map.class);

        assertThat(approve.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
        assertThat(String.valueOf(approve.getBody().get("error"))).contains("30.00 USD can be withdrawn");
        assertThat(ledgerBalance(agent.id(), "USD")).isEqualByComparingTo("100");
    }

    // ── platform revenue ────────────────────────────────────────────────────

    @Test
    void concurrentSwapsChainThePlatformAccountWithoutLosingFees() throws Exception {
        int n = 8;
        List<Transaction> txns = new ArrayList<>();
        for (int i = 0; i < n; i++) {
            MerchantCtx merchant = seedMerchant();
            AgentCtx agent = seedAgent("+88017110006" + (10 + i), new BigDecimal("5000"));
            Transaction t = txn(createPayment(merchant, "plat-" + i + "-" + System.nanoTime(), 100.00));
            // Spread the swaps over distinct agents and merchants: the only account
            // they all share is PLATFORM.
            jdbc.update("UPDATE transactions SET assigned_agent_id = ? WHERE id = ?", agent.id(), t.getId());
            txns.add(t);
        }

        List<Object> results = new ArrayList<>();
        int[] next = {0};
        results.addAll(concurrently(n, () -> {
            Transaction t;
            synchronized (next) { t = txns.get(next[0]++); }
            return orchestrator.verifyPayment(t.getId(), "TRX-" + t.getId(), "IT").getState();
        }));

        assertThat(results).containsOnly(TransactionState.COMPLETED);
        List<LedgerEntry> platform = ledgerRepo.findByAccountIdAndCurrencyOrderByCreatedAtDescSeqDesc("PLATFORM", "USD");
        BigDecimal fees = platform.stream().map(LedgerEntry::getAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
        assertThat(platform).hasSize(n);
        assertThat(platform.get(0).getBalanceAfter()).isEqualByComparingTo(fees);
        assertThat(integrity.check().chainBreakCount()).isZero();
    }

    // ── payout status changes ───────────────────────────────────────────────

    @Test
    void anAdminRejectAndTheBroadcastNeverBothWin() throws Exception {
        MerchantCtx merchant = seedMerchant();
        fund(merchant, "1000");
        String admin = superAdmin();

        int rounds = 5;
        for (int round = 0; round < rounds; round++) {
            ResponseEntity<Map> created = settle(merchant, 20);
            assertThat(created.getBody().get("status")).isEqualTo("APPROVED");
            UUID id = UUID.fromString((String) created.getBody().get("id"));

            List<Object> outcome = concurrently(2, new Callable<>() {
                private final java.util.concurrent.atomic.AtomicInteger turn = new java.util.concurrent.atomic.AtomicInteger();
                @Override
                public Object call() {
                    if (turn.getAndIncrement() == 0) {
                        try { payoutService.broadcast(id); return "broadcast"; } catch (RuntimeException e) { return e; }
                    }
                    return rest.exchange(base() + "/api/admin/settlements/" + id + "/reject", HttpMethod.POST,
                            new HttpEntity<>(Map.of("reason", "race"), bearer(admin)), Map.class).getStatusCode().value();
                }
            });
            int rejectStatus = outcome.stream().filter(o -> o instanceof Integer).map(o -> (Integer) o).findFirst().orElseThrow();

            PayoutRequest pr = payoutRepo.findById(id).orElseThrow();
            if (pr.getStatus() == PayoutStatus.REJECTED) {
                assertThat(rejectStatus).isEqualTo(200);
                assertThat(pr.getTxHash()).as("a rejected payout was never sent").isNull();
            } else {
                assertThat(pr.getStatus()).isIn(PayoutStatus.SUBMITTED, PayoutStatus.CONFIRMED);
                assertThat(rejectStatus).as("a sent payout can't be rejected").isEqualTo(409);
            }
        }

        // The ledger agrees with the statuses: only payouts that were sent stay debited.
        long sent = payoutRepo.findByMerchantIdOrderByCreatedAtDesc(merchant.id()).stream()
                .filter(p -> p.getStatus() == PayoutStatus.SUBMITTED || p.getStatus() == PayoutStatus.CONFIRMED)
                .count();
        assertThat(ledgerBalance(merchant.id(), "USD"))
                .isEqualByComparingTo(new BigDecimal("1000").subtract(new BigDecimal(20 * sent)));
    }
}
