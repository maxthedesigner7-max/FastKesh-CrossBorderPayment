package com.fastkesh.controller.agent;

import com.fastkesh.entity.*;
import com.fastkesh.repository.SystemUserRepository;
import com.fastkesh.repository.AgentProfileRepository;
import com.fastkesh.repository.AgentWithdrawalRepository;
import com.fastkesh.repository.BankDepositRepository;
import com.fastkesh.service.LedgerService;
import com.fastkesh.service.NotificationService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/agent/finance")
public class AgentFinanceController {

    private final SystemUserRepository userRepo;
    private final AgentProfileRepository agentRepo;
    private final BankDepositRepository depositRepo;
    private final AgentWithdrawalRepository withdrawalRepo;
    private final LedgerService ledgerService;
    private final NotificationService notificationService;
    private final com.fastkesh.service.AgentMatchingService matchingService;

    public AgentFinanceController(SystemUserRepository userRepo,
                                  AgentProfileRepository agentRepo,
                                  BankDepositRepository depositRepo,
                                  AgentWithdrawalRepository withdrawalRepo,
                                  LedgerService ledgerService,
                                  NotificationService notificationService,
                                  com.fastkesh.service.AgentMatchingService matchingService) {
        this.userRepo = userRepo;
        this.agentRepo = agentRepo;
        this.depositRepo = depositRepo;
        this.withdrawalRepo = withdrawalRepo;
        this.ledgerService = ledgerService;
        this.notificationService = notificationService;
        this.matchingService = matchingService;
    }

    /** This agent's float top-ups, newest first. */
    @GetMapping("/deposits")
    public com.fastkesh.dto.response.PageResponse<BankDeposit> getMyDeposits(
            @org.springframework.web.bind.annotation.RequestParam(required = false) Integer page,
            @org.springframework.web.bind.annotation.RequestParam(required = false) Integer size,
            @org.springframework.web.bind.annotation.RequestParam(required = false) String status) {
        AgentProfile agent = getAuthenticatedAgent();
        var spec = com.fastkesh.util.Specs.<BankDeposit>all(
                com.fastkesh.util.Specs.eq("matchedAgentId", agent.getId()),
                com.fastkesh.util.Specs.eq("status", com.fastkesh.util.Paging.parseEnum(
                        com.fastkesh.entity.DepositStatus.class, status, "status")));
        return com.fastkesh.dto.response.PageResponse.of(depositRepo.findAll(spec,
                com.fastkesh.util.Paging.of(page, size, org.springframework.data.domain.Sort.by(
                        org.springframework.data.domain.Sort.Direction.DESC, "createdAt"))),
                com.fastkesh.util.Summaries.countsAndAmounts(
                        depositRepo.summarizeByStatusAndCurrencyForAgent(agent.getId())));
    }

    @PostMapping("/deposits")
    public ResponseEntity<?> submitDeposit(@RequestBody Map<String, Object> body) {
        AgentProfile agent = getAuthenticatedAgent();

        String amountStr = body.get("amount").toString();
        BigDecimal amount = new BigDecimal(amountStr);
        String referenceId = body.get("referenceId").toString();
        String paymentMethod = body.getOrDefault("paymentMethod", "BANK").toString();

        BankDeposit deposit = new BankDeposit();
        deposit.setAgentReference(agent.getUniqueReference());
        deposit.setMatchedAgentId(agent.getId());
        deposit.setAmount(amount);
        deposit.setCurrency(body.getOrDefault("currency", "BDT").toString());
        deposit.setBankTxnId(paymentMethod + "-" + referenceId);
        deposit.setStatus(DepositStatus.PENDING);

        depositRepo.save(deposit);

        notificationService.notifyAdmins("Agent float request",
                agent.getFullName() + " requested a " + NotificationService.amt(amount) + " " + deposit.getCurrency() + " float top-up.",
                Notification.NotificationType.INFO);

        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("message", "Deposit request submitted successfully"));
    }

    /** This agent's commission payout requests, newest first. */
    @GetMapping("/withdrawals")
    public com.fastkesh.dto.response.PageResponse<AgentWithdrawal> getMyWithdrawals(
            @org.springframework.web.bind.annotation.RequestParam(required = false) Integer page,
            @org.springframework.web.bind.annotation.RequestParam(required = false) Integer size,
            @org.springframework.web.bind.annotation.RequestParam(required = false) String status) {
        AgentProfile agent = getAuthenticatedAgent();
        var spec = com.fastkesh.util.Specs.<AgentWithdrawal>all(
                com.fastkesh.util.Specs.eq("agentId", agent.getId()),
                com.fastkesh.util.Specs.eq("status", com.fastkesh.util.Paging.parseEnum(
                        com.fastkesh.entity.WithdrawalStatus.class, status, "status")));
        return com.fastkesh.dto.response.PageResponse.of(withdrawalRepo.findAll(spec,
                com.fastkesh.util.Paging.of(page, size, org.springframework.data.domain.Sort.by(
                        org.springframework.data.domain.Sort.Direction.DESC, "createdAt"))),
                com.fastkesh.util.Summaries.countsAndAmounts(
                        withdrawalRepo.summarizeByStatusAndCurrencyForAgent(agent.getId())));
    }

    @PostMapping("/withdrawals")
    public ResponseEntity<?> submitWithdrawal(@RequestBody Map<String, Object> body) {
        AgentProfile agent = getAuthenticatedAgent();

        BigDecimal amount = new BigDecimal(body.get("amount").toString());
        if (amount.signum() <= 0) {
            return ResponseEntity.badRequest().body(Map.of("error", "Amount must be greater than zero"));
        }
        // Float backing the agent's open payments can't be withdrawn. Approval
        // re-checks this against the ledger; this is the early answer.
        BigDecimal available = matchingService.availableFloat(agent.getId());
        if (amount.compareTo(available) > 0) {
            return ResponseEntity.badRequest().body(Map.of("error", "Insufficient balance: "
                    + available.max(BigDecimal.ZERO).setScale(2, java.math.RoundingMode.DOWN)
                    + " USD can be withdrawn (the rest backs your open payments)."));
        }

        AgentWithdrawal withdrawal = new AgentWithdrawal();
        withdrawal.setAgentId(agent.getId());
        withdrawal.setAgentName(agent.getFullName());
        withdrawal.setAmount(amount);
        withdrawal.setPayoutMethod(body.getOrDefault("payoutMethod", "BANK").toString());
        withdrawal.setAccountDetails(body.getOrDefault("accountDetails", "").toString());
        withdrawal.setStatus(WithdrawalStatus.PENDING);
        withdrawalRepo.save(withdrawal);

        notificationService.notifyAdmins("Agent payout request",
                agent.getFullName() + " requested a $" + NotificationService.amt(amount) + " commission payout.",
                Notification.NotificationType.INFO);

        // NOTE: Do NOT post a ledger DEBIT here. The debit is posted once and only once
        // when admin calls approveAgentWithdrawal(). Posting it here would cause a
        // double-debit (agent loses their earnings twice).

        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("message", "Withdrawal request submitted successfully", "id", withdrawal.getId()));
    }

    private AgentProfile getAuthenticatedAgent() {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        return agentRepo.findByEmail(email)
                .orElseThrow(() -> new java.util.NoSuchElementException("Agent profile not found for: " + email));
    }
}
