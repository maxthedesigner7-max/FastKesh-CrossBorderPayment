package com.fastkesh.it;

import com.fastkesh.entity.AccountType;
import com.fastkesh.entity.AgentWithdrawal;
import com.fastkesh.entity.BankDeposit;
import com.fastkesh.entity.DepositStatus;
import com.fastkesh.entity.LedgerEntryType;
import com.fastkesh.entity.MerchantWithdrawal;
import com.fastkesh.entity.WithdrawalStatus;
import com.fastkesh.repository.AgentWithdrawalRepository;
import com.fastkesh.repository.BankDepositRepository;
import com.fastkesh.repository.MerchantWithdrawalRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import java.math.BigDecimal;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * The admin approve / reject / complete buttons move real money. Each transition
 * must happen at most once and only from the state it belongs to — a double
 * click, an out-of-order click, or a reject after approval must never leave the
 * ledger disagreeing with the request's status.
 */
class AdminFinanceStateIT extends AbstractPipelineIT {

    @Autowired BankDepositRepository depositRepo;
    @Autowired MerchantWithdrawalRepository withdrawalRepo;
    @Autowired AgentWithdrawalRepository agentWithdrawalRepo;

    private String adminJwt;

    @BeforeEach
    void admin() {
        jdbc.execute("TRUNCATE bank_deposits, merchant_withdrawals, agent_withdrawals RESTART IDENTITY CASCADE");
        createLogin("finance-admin@fastkesh.test", "SUPER_ADMIN", "finance-admin-pw-1");
        adminJwt = login("finance-admin@fastkesh.test", "finance-admin-pw-1", "SUPER_ADMIN");
    }

    private ResponseEntity<Map> post(String path, Map<String, ?> body) {
        return rest.exchange(base() + "/api/admin/finance" + path, HttpMethod.POST,
                new HttpEntity<>(body, bearer(adminJwt)), Map.class);
    }

    private BigDecimal bal(Object accountId, String ccy) {
        return ledgerService.getCurrentBalance(accountId.toString(), ccy);
    }

    @Test
    void aFloatDepositIsCreditedExactlyOnceWhateverTheClickOrder() {
        AgentCtx agent = seedAgent("+8801711000201", new BigDecimal("100"));
        BankDeposit d = new BankDeposit();
        d.setMatchedAgentId(agent.id());
        d.setAmount(new BigDecimal("250"));
        d.setCurrency("USD");
        d.setBankTxnId("BANK-" + System.nanoTime());
        d.setStatus(DepositStatus.PENDING);
        d = depositRepo.save(d);

        assertThat(post("/deposits/" + d.getId() + "/approve", Map.of()).getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(bal(agent.id(), "USD")).isEqualByComparingTo("350");

        // approve -> reject -> approve used to credit twice (reject flipped the
        // status without undoing the credit, so the second approve went through).
        assertThat(post("/deposits/" + d.getId() + "/reject", Map.of("reason", "oops")).getStatusCode())
                .isEqualTo(HttpStatus.CONFLICT);
        assertThat(post("/deposits/" + d.getId() + "/approve", Map.of()).getStatusCode()).isEqualTo(HttpStatus.OK);

        assertThat(bal(agent.id(), "USD")).isEqualByComparingTo("350");
        assertThat(depositRepo.findById(d.getId()).orElseThrow().getStatus()).isEqualTo(DepositStatus.APPROVED);
    }

    @Test
    void rejectingAnApprovedMerchantPayoutReversesTheWholeSwap() {
        MerchantCtx merchant = seedMerchant();
        AgentCtx agent = seedAgent("+8801711000202", new BigDecimal("0"));
        ledgerService.postManualEntry(merchant.id().toString(), "USD", new BigDecimal("100"),
                LedgerEntryType.CREDIT, AccountType.MERCHANT, "IT merchant funds");
        ledgerService.postManualEntry(agent.id().toString(), "BDT", new BigDecimal("20000"),
                LedgerEntryType.CREDIT, AccountType.AGENT, "IT agent BDT float");

        MerchantWithdrawal w = new MerchantWithdrawal();
        w.setMerchantId(merchant.id());
        w.setMerchantName("IT Merchant");
        w.setAmount(new BigDecimal("5600")); // BDT — $50 at 112 BDT/USD
        w.setCurrency("BDT");
        w.setAccountName("Customer");
        w.setAccountNumber("01700000000");
        w.setBankName("bKash");
        w = withdrawalRepo.save(w);

        // Can't be marked completed before it's approved (that skipped the swap).
        assertThat(post("/withdrawals/" + w.getId() + "/complete", Map.of()).getStatusCode())
                .isEqualTo(HttpStatus.CONFLICT);

        assertThat(post("/withdrawals/" + w.getId() + "/approve", Map.of()).getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(bal(merchant.id(), "USD")).isEqualByComparingTo("50");
        assertThat(bal(agent.id(), "BDT")).isEqualByComparingTo("14400");

        // Reject after approval: every leg goes back, not just the status.
        assertThat(post("/withdrawals/" + w.getId() + "/reject", Map.of("reason", "agent could not deliver"))
                .getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(bal(merchant.id(), "USD")).isEqualByComparingTo("100");
        assertThat(bal(agent.id(), "BDT")).isEqualByComparingTo("20000");
        assertThat(bal(agent.id(), "USD")).isEqualByComparingTo("0");
        assertThat(bal("PLATFORM", "USD")).isEqualByComparingTo("0");
        assertThat(withdrawalRepo.findById(w.getId()).orElseThrow().getStatus()).isEqualTo(WithdrawalStatus.REJECTED);

        // …and only once.
        assertThat(post("/withdrawals/" + w.getId() + "/reject", Map.of("reason", "again")).getStatusCode())
                .isEqualTo(HttpStatus.CONFLICT);
        assertThat(bal(merchant.id(), "USD")).isEqualByComparingTo("100");
    }

    @Test
    void anAgentPayoutIsDebitedOnApprovalAndCreditedBackOnReject() {
        AgentCtx agent = seedAgent("+8801711000203", new BigDecimal("300"));
        AgentWithdrawal w = new AgentWithdrawal();
        w.setAgentId(agent.id());
        w.setAgentName("IT Agent");
        w.setAmount(new BigDecimal("120"));
        w.setCurrency("USD");
        w.setPayoutMethod("BANK");
        w.setAccountDetails("IT bank 123");
        w = agentWithdrawalRepo.save(w);

        // PENDING -> COMPLETED used to pay out without ever debiting the agent.
        assertThat(post("/agent-withdrawals/" + w.getId() + "/complete", Map.of()).getStatusCode())
                .isEqualTo(HttpStatus.CONFLICT);
        assertThat(bal(agent.id(), "USD")).isEqualByComparingTo("300");

        assertThat(post("/agent-withdrawals/" + w.getId() + "/approve", Map.of()).getStatusCode())
                .isEqualTo(HttpStatus.OK);
        assertThat(bal(agent.id(), "USD")).isEqualByComparingTo("180");

        assertThat(post("/agent-withdrawals/" + w.getId() + "/reject", Map.of("reason", "wrong account"))
                .getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(bal(agent.id(), "USD")).isEqualByComparingTo("300");
        assertThat(agentWithdrawalRepo.findById(w.getId()).orElseThrow().getStatus())
                .isEqualTo(WithdrawalStatus.REJECTED);
    }
}
