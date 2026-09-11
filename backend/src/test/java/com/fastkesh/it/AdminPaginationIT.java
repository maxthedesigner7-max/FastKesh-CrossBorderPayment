package com.fastkesh.it;

import com.fastkesh.entity.AuditAction;
import com.fastkesh.entity.AuditLog;
import com.fastkesh.entity.MerchantWithdrawal;
import com.fastkesh.entity.Transaction;
import com.fastkesh.entity.TransactionState;
import com.fastkesh.repository.AuditLogRepository;
import com.fastkesh.repository.MerchantWithdrawalRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Admin lists are server-paged: bounded pages, filters and search applied in the
 * database, and KPI summaries computed over the whole table — not just the page.
 */
@SuppressWarnings("unchecked")
class AdminPaginationIT extends AbstractPipelineIT {

    @Autowired AuditLogRepository auditRepo;
    @Autowired MerchantWithdrawalRepository withdrawalRepo;

    private String admin;

    @BeforeEach
    void signIn() {
        jdbc.execute("TRUNCATE audit_logs, merchant_withdrawals RESTART IDENTITY CASCADE");
        createLogin("paging-admin@fastkesh.test", "SUPER_ADMIN", "paging-admin-pw-1");
        admin = login("paging-admin@fastkesh.test", "paging-admin-pw-1", "SUPER_ADMIN");
    }

    private Map<String, Object> get(String path, String jwt) {
        ResponseEntity<Map> res = rest.exchange(base() + path, HttpMethod.GET, new HttpEntity<>(bearer(jwt)), Map.class);
        assertThat(res.getStatusCode()).as(path).isEqualTo(HttpStatus.OK);
        return res.getBody();
    }

    private void txn(String externalId, TransactionState state, String usd) {
        Transaction t = new Transaction();
        t.setExternalId(externalId);
        t.setMerchantId(UUID.randomUUID());
        t.setUsdAmount(new BigDecimal(usd));
        t.setLocalAmount(new BigDecimal(usd).multiply(new BigDecimal("112")));
        t.setTargetCurrency("BDT");
        t.setState(state);
        t.setPaymentPageToken(UUID.randomUUID().toString());
        txnRepo.save(t);
    }

    @Test
    void transactionsArePagedFilteredAndSummarisedOverTheWholeTable() {
        for (int i = 0; i < 20; i++) txn("paged-done-" + i, TransactionState.COMPLETED, "10");
        for (int i = 0; i < 5; i++) txn("paged-open-" + i, TransactionState.ASSIGNED, "5");
        txn("needle-XYZ-42", TransactionState.EXPIRED, "1");

        Map<String, Object> first = get("/api/admin/transactions?page=0&size=10", admin);
        assertThat((List<?>) first.get("items")).hasSize(10);
        assertThat(first.get("total")).isEqualTo(26);
        assertThat(first.get("totalPages")).isEqualTo(3);
        assertThat(((Map<String, Object>) ((List<?>) first.get("items")).get(0)).get("externalId"))
                .isEqualTo("needle-XYZ-42"); // newest first

        Map<String, Object> summary = (Map<String, Object>) first.get("summary");
        assertThat(summary.get("total")).isEqualTo(26);
        assertThat(summary.get("completed")).isEqualTo(20);
        assertThat(new BigDecimal(summary.get("completedUsd").toString())).isEqualByComparingTo("200");
        assertThat(new BigDecimal(summary.get("pendingUsd").toString())).isEqualByComparingTo("25");
        assertThat(new BigDecimal(summary.get("successRate").toString())).isEqualByComparingTo("76.9");

        assertThat((List<?>) get("/api/admin/transactions?page=2&size=10", admin).get("items")).hasSize(6);
        assertThat(get("/api/admin/transactions?state=ASSIGNED", admin).get("total")).isEqualTo(5);
        assertThat(get("/api/admin/transactions?q=xyz-4", admin).get("total")).isEqualTo(1);
        // The summary stays whole-table under a filter (the KPI cards don't jump around).
        assertThat(((Map<String, Object>) get("/api/admin/transactions?state=ASSIGNED", admin).get("summary")).get("total"))
                .isEqualTo(26);

        assertThat(get("/api/admin/transactions?size=100000", admin).get("size")).isEqualTo(200);
        assertThat(rest.exchange(base() + "/api/admin/transactions?state=BOGUS", HttpMethod.GET,
                new HttpEntity<>(bearer(admin)), Map.class).getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
    }

    @Test
    void theAuditTrailIsNoLongerCutOffAtTheLatest100() {
        for (int i = 0; i < 130; i++) {
            AuditLog a = new AuditLog();
            a.setPerformerEmail(i % 2 == 0 ? "paging-admin@fastkesh.test" : "other-admin@fastkesh.test");
            a.setPerformerName("x");
            a.setAction(AuditAction.LOGIN);
            a.setIpAddress("127.0.0.1");
            a.setDetails("event " + i);
            auditRepo.save(a);
        }
        Map<String, Object> page3 = get("/api/admin/audit?page=2&size=50", admin);
        assertThat((long) ((Number) page3.get("total")).longValue()).isGreaterThanOrEqualTo(130);
        assertThat((List<?>) page3.get("items")).isNotEmpty(); // rows 101+ are reachable
        assertThat(((Map<String, Object>) page3.get("summary")).get("performers")).isEqualTo(2);

        // Profile's "my activity" only shows the caller's own events.
        List<Map<String, Object>> mine = (List<Map<String, Object>>) get("/api/admin/logs?size=200", admin).get("items");
        assertThat(mine).isNotEmpty().allSatisfy(l -> assertThat(l.get("performerEmail")).isEqualTo("paging-admin@fastkesh.test"));
    }

    @Test
    void webhookDeliveriesAreForAdminsOnly() {
        MerchantCtx merchant = seedMerchant();
        String email = merchantRepo.findById(merchant.id()).orElseThrow().getContactEmail();
        createLogin(email, "MERCHANT", "merchant-paging-pw-1");
        String mjwt = login(email, "merchant-paging-pw-1", "MERCHANT");

        // The old path under /api/merchant/** handed every merchant's deliveries to any merchant.
        assertThat(rest.exchange(base() + "/api/merchant/webhooks/admin/logs", HttpMethod.GET,
                new HttpEntity<>(bearer(mjwt)), String.class).getStatusCode()).isNotEqualTo(HttpStatus.OK);
        assertThat(rest.exchange(base() + "/api/admin/webhook-deliveries", HttpMethod.GET,
                new HttpEntity<>(bearer(mjwt)), String.class).getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN);

        Map<String, Object> page = get("/api/admin/webhook-deliveries?size=5", admin);
        assertThat(page).containsKeys("items", "total", "summary");
    }

    @Test
    void theCustomerDirectoryIsGroupedAndPagedInTheDatabase() {
        UUID merchantId = UUID.randomUUID();
        withdrawal(merchantId, "Rahim", "01711111111", "100");
        withdrawal(merchantId, "Rahim U.", "01711111111", "50");   // same recipient, newer name
        withdrawal(merchantId, "Karim", "01722222222", "70");
        withdrawal(merchantId, "Nasreen", "01733333333", "30");    // most recent

        Map<String, Object> page = get("/api/admin/customers?size=2", admin);
        assertThat(page.get("total")).isEqualTo(3);
        List<Map<String, Object>> items = (List<Map<String, Object>>) page.get("items");
        assertThat(items).hasSize(2);
        assertThat(items.get(0).get("phone")).isEqualTo("01733333333");

        Map<String, Object> rahim = ((List<Map<String, Object>>) get("/api/admin/customers?q=0171111", admin).get("items")).get(0);
        assertThat(rahim.get("payoutCount")).isEqualTo(2);
        assertThat(rahim.get("name")).isEqualTo("Rahim U.");
        assertThat(new BigDecimal(rahim.get("totalPaidOut").toString())).isEqualByComparingTo("150");
    }

    @Test
    void everyAdminListAnswersWithAPage() {
        for (String path : List.of("/api/admin/finance/deposits", "/api/admin/finance/withdrawals",
                "/api/admin/finance/agent-withdrawals", "/api/admin/finance/disputes", "/api/admin/sightings",
                "/api/admin/settlements", "/api/admin/kyc", "/api/admin/support/tickets", "/api/admin/merchants",
                "/api/admin/agents", "/api/admin/deposits", "/api/admin/balances/ledger?currency=USD")) {
            Map<String, Object> page = get(path + (path.contains("?") ? "&" : "?") + "size=3", admin);
            assertThat(page).as(path).containsKeys("items", "page", "size", "total", "totalPages");
            assertThat(page.get("size")).as(path).isEqualTo(3);
        }
    }

    @Test
    void theDashboardAndCorridorStatsNoLongerLoadWholeTables() {
        seedMerchant();
        txn("dash-1", TransactionState.COMPLETED, "10");
        txn("dash-2", TransactionState.COMPLETED, "20");

        Map<String, Object> dash = get("/api/admin/dashboard", admin);
        assertThat(((Number) dash.get("totalMerchants")).longValue()).isEqualTo(1);
        assertThat((List<?>) dash.get("recentTransactions")).hasSize(2);

        Map<String, Object> bdt = (Map<String, Object>) get("/api/admin/analytics/corridors", admin).get("BDT");
        assertThat(bdt.get("txnCount")).isEqualTo(2);
        assertThat(new BigDecimal(bdt.get("volumeBdt").toString())).isEqualByComparingTo("3360");
    }

    private void withdrawal(UUID merchantId, String name, String phone, String amount) {
        MerchantWithdrawal w = new MerchantWithdrawal();
        w.setMerchantId(merchantId);
        w.setMerchantName("M");
        w.setAccountName(name);
        w.setAccountNumber(phone);
        w.setBankName("bKash");
        w.setAmount(new BigDecimal(amount));
        w.setCurrency("BDT");
        withdrawalRepo.save(w);
    }
}
