package com.fastkesh.it;

import com.fastkesh.entity.MerchantWithdrawal;
import com.fastkesh.entity.Transaction;
import com.fastkesh.entity.TransactionState;
import com.fastkesh.entity.WithdrawalStatus;
import com.fastkesh.repository.MerchantWithdrawalRepository;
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
 * The merchant and agent portals used to load a tenant's entire history on every
 * page view — every payment, payout and commission. These lists are now paged in
 * the database, with the KPI summaries computed over the whole tenant.
 */
@SuppressWarnings("unchecked")
class PortalPaginationIT extends AbstractPipelineIT {

    @Autowired MerchantWithdrawalRepository withdrawalRepo;

    private Map<String, Object> get(String path, String jwt) {
        ResponseEntity<Map> res = rest.exchange(base() + path, HttpMethod.GET, new HttpEntity<>(bearer(jwt)), Map.class);
        assertThat(res.getStatusCode()).as(path).isEqualTo(HttpStatus.OK);
        return res.getBody();
    }

    /** A merchant with a portal login. */
    private String merchantLogin(UUID merchantId) {
        String email = merchantRepo.findById(merchantId).orElseThrow().getContactEmail();
        createLogin(email, "MERCHANT", "portal-paging-pw-1");
        return login(email, "portal-paging-pw-1", "MERCHANT");
    }

    private void txn(UUID merchantId, UUID agentId, String externalId, TransactionState state, String usd) {
        Transaction t = new Transaction();
        t.setExternalId(externalId);
        t.setMerchantId(merchantId);
        t.setAssignedAgentId(agentId);
        t.setUsdAmount(new BigDecimal(usd));
        t.setLocalAmount(new BigDecimal(usd).multiply(new BigDecimal("112")));
        t.setTargetCurrency("BDT");
        t.setState(state);
        t.setPaymentPageToken(UUID.randomUUID().toString());
        txnRepo.save(t);
    }

    private void payout(UUID merchantId, UUID agentId, WithdrawalStatus status, String amount) {
        MerchantWithdrawal w = new MerchantWithdrawal();
        w.setMerchantId(merchantId);
        w.setAssignedAgentId(agentId);
        w.setMerchantName("IT Merchant");
        w.setAmount(new BigDecimal(amount));
        w.setCurrency("BDT");
        w.setStatus(status);
        w.setBankName("bKash");
        w.setAccountName("Rahim");
        w.setAccountNumber("01711111111");
        withdrawalRepo.save(w);
    }

    @Test
    void merchantPaymentsArePagedAndSummarisedOverTheWholeAccount() {
        MerchantCtx merchant = seedMerchant();
        String jwt = merchantLogin(merchant.id());
        UUID other = seedMerchant().id();

        for (int i = 0; i < 12; i++) txn(merchant.id(), null, "mp-done-" + i, TransactionState.COMPLETED, "10");
        for (int i = 0; i < 3; i++) txn(merchant.id(), null, "mp-open-" + i, TransactionState.ASSIGNED, "5");
        txn(merchant.id(), null, "mp-needle-QQ", TransactionState.VERIFIED, "7");
        txn(other, null, "someone-elses", TransactionState.COMPLETED, "999");

        Map<String, Object> first = get("/api/merchant/transactions?page=0&size=10", jwt);
        assertThat((List<?>) first.get("items")).hasSize(10);
        assertThat(first.get("total")).isEqualTo(16);   // the other merchant's payment is not here
        assertThat(first.get("totalPages")).isEqualTo(2);

        Map<String, Object> summary = (Map<String, Object>) first.get("summary");
        assertThat(summary.get("total")).isEqualTo(16);
        assertThat(new BigDecimal(summary.get("completedUsd").toString())).isEqualByComparingTo("120");
        assertThat(((Map<String, Object>) summary.get("byState")).get("ASSIGNED")).isEqualTo(3);

        // Search and the single-state filter run in the database.
        assertThat(get("/api/merchant/transactions?q=needle-qq", jwt).get("total")).isEqualTo(1);
        assertThat(get("/api/merchant/transactions?state=ASSIGNED", jwt).get("total")).isEqualTo(3);

        // Deposits asks for two states at once; the summary still covers everything.
        Map<String, Object> deposits = get("/api/merchant/transactions?state=COMPLETED,VERIFIED", jwt);
        assertThat(deposits.get("total")).isEqualTo(13);
        assertThat(((Map<String, Object>) deposits.get("summary")).get("total")).isEqualTo(16);

        assertThat(rest.exchange(base() + "/api/merchant/transactions?state=COMPLETED,NOPE", HttpMethod.GET,
                new HttpEntity<>(bearer(jwt)), Map.class).getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
    }

    @Test
    void everyMerchantListAnswersWithAPage() {
        MerchantCtx merchant = seedMerchant();
        String jwt = merchantLogin(merchant.id());
        payout(merchant.id(), null, WithdrawalStatus.COMPLETED, "500");
        payout(merchant.id(), null, WithdrawalStatus.PENDING, "250");

        for (String path : List.of("/api/merchant/transactions", "/api/merchant/withdrawals",
                "/api/merchant/disputes", "/api/merchant/webhooks/logs", "/api/merchant/customers",
                "/api/merchant/crypto-settlements")) {
            Map<String, Object> page = get(path + "?size=3", jwt);
            assertThat(page).as(path).containsKeys("items", "page", "size", "total", "totalPages");
            assertThat(page.get("size")).as(path).isEqualTo(3);
        }

        // The payout KPI tiles read their totals from the summary.
        Map<String, Object> byStatus = (Map<String, Object>)
                ((Map<String, Object>) get("/api/merchant/withdrawals?size=1", jwt).get("summary")).get("byStatus");
        Map<String, Object> completed = (Map<String, Object>) byStatus.get("COMPLETED");
        assertThat(completed.get("count")).isEqualTo(1);
        assertThat(new BigDecimal(((Map<String, Object>) completed.get("amounts")).get("BDT").toString()))
                .isEqualByComparingTo("500");
    }

    @Test
    void agentListsArePagedAndScopedToTheAgent() {
        String email = "portal-paging-agent@agents.fastkesh.test";
        AgentCtx agent = seedAgent("01799999999", new BigDecimal("5000"), email);
        createLogin(email, "AGENT", "portal-paging-pw-2");
        String jwt = login(email, "portal-paging-pw-2", "AGENT");

        MerchantCtx merchant = seedMerchant();
        AgentCtx other = seedAgent("01788888888", new BigDecimal("100"));

        for (int i = 0; i < 7; i++) txn(merchant.id(), agent.id(), "ap-done-" + i, TransactionState.COMPLETED, "10");
        txn(merchant.id(), other.id(), "not-mine", TransactionState.COMPLETED, "99");
        payout(merchant.id(), agent.id(), WithdrawalStatus.APPROVED, "300");
        payout(merchant.id(), other.id(), WithdrawalStatus.APPROVED, "900");

        Map<String, Object> txns = get("/api/agent/transactions?size=5", jwt);
        assertThat((List<?>) txns.get("items")).hasSize(5);
        assertThat(txns.get("total")).isEqualTo(7);     // the other agent's payment is not here
        Map<String, Object> byState = (Map<String, Object>)
                ((Map<String, Object>) txns.get("summary")).get("byState");
        assertThat(byState.get("COMPLETED")).isEqualTo(7);

        Map<String, Object> payouts = get("/api/agent/merchant-withdrawals?size=5", jwt);
        assertThat(payouts.get("total")).isEqualTo(1);
        Map<String, Object> approved = (Map<String, Object>) ((Map<String, Object>)
                ((Map<String, Object>) payouts.get("summary")).get("byStatus")).get("APPROVED");
        assertThat(new BigDecimal(((Map<String, Object>) approved.get("amounts")).get("BDT").toString()))
                .isEqualByComparingTo("300");
        assertThat(get("/api/agent/merchant-withdrawals?q=rahim", jwt).get("total")).isEqualTo(1);
        assertThat(get("/api/agent/merchant-withdrawals?q=nobody", jwt).get("total")).isEqualTo(0);

        for (String path : List.of("/api/agent/customers", "/api/agent/commissions",
                "/api/agent/finance/deposits", "/api/agent/finance/withdrawals")) {
            Map<String, Object> page = get(path + "?size=3", jwt);
            assertThat(page).as(path).containsKeys("items", "page", "size", "total", "totalPages");
            assertThat(page.get("size")).as(path).isEqualTo(3);
        }

        // Earnings carries the totals alongside one page of commission history.
        Map<String, Object> earnings = get("/api/agent/earnings?size=5", jwt);
        assertThat(earnings).containsKeys("totalEarned", "todayEarned", "totalSwaps", "history");
        assertThat((Map<String, Object>) earnings.get("history")).containsKeys("items", "total", "totalPages");
    }
}
