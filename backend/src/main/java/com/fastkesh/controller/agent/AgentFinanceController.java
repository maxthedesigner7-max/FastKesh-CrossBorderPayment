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

    public AgentFinanceController(SystemUserRepository userRepo,
                                  AgentProfileRepository agentRepo,
                                  BankDepositRepository depositRepo,
                                  AgentWithdrawalRepository withdrawalRepo,
                                  LedgerService ledgerService,
                                  NotificationService notificationService) {
        this.userRepo = userRepo;
        this.agentRepo = agentRepo;
        this.depositRepo = depositRepo;
        this.withdrawalRepo = withdrawalRepo;
        this.ledgerService = ledgerService;
        this.notificationService = notificationService;
    }

    @GetMapping("/deposits")
    public ResponseEntity<?> getMyDeposits() {
        AgentProfile agent = getAuthenticatedAgent();
        List<BankDeposit> myDeposits = depositRepo.findByMatchedAgentIdOrderByCreatedAtDesc(agent.getId());
        return ResponseEntity.ok(myDeposits);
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

    @GetMapping("/withdrawals")
    public ResponseEntity<?> getMyWithdrawals() {
        AgentProfile agent = getAuthenticatedAgent();
        List<AgentWithdrawal> withdrawals = withdrawalRepo.findByAgentIdOrderByCreatedAtDesc(agent.getId());
        return ResponseEntity.ok(withdrawals);
    }

    @PostMapping("/withdrawals")
    public ResponseEntity<?> submitWithdrawal(@RequestBody Map<String, Object> body) {
        AgentProfile agent = getAuthenticatedAgent();

        BigDecimal amount = new BigDecimal(body.get("amount").toString());
        BigDecimal balance = ledgerService.getCurrentBalance(agent.getId().toString(), "USD");

        if (amount.compareTo(balance) > 0) {
            return ResponseEntity.badRequest().body(Map.of("error", "Insufficient balance"));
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
