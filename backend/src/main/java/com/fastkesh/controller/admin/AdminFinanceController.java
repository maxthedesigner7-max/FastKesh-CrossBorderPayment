package com.fastkesh.controller.admin;

import com.fastkesh.entity.*;
import com.fastkesh.repository.AgentWithdrawalRepository;
import com.fastkesh.repository.BankDepositRepository;
import com.fastkesh.repository.FxRateRepository;
import com.fastkesh.repository.MerchantWithdrawalRepository;
import com.fastkesh.repository.MerchantRepository;
import com.fastkesh.service.LedgerService;
import com.fastkesh.service.NotificationService;
import java.math.BigDecimal;
import java.math.RoundingMode;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * AdminFinanceController
 *
 * Centralized controller for managing Agent Deposits and Merchant Withdrawals.
 */
@RestController
@RequestMapping("/api/admin/finance")
public class AdminFinanceController {

    private static final Logger log = LoggerFactory.getLogger(AdminFinanceController.class);

    private final BankDepositRepository depositRepo;
    private final MerchantWithdrawalRepository withdrawalRepo;
    private final AgentWithdrawalRepository agentWithdrawalRepo;
    private final com.fastkesh.repository.DisputeRepository disputeRepo;
    private final com.fastkesh.service.DisputeService disputeService;
    private final LedgerService ledgerService;
    private final NotificationService notificationService;
    private final MerchantRepository merchantRepo;
    private final com.fastkesh.repository.AgentProfileRepository agentRepo;
    private final com.fastkesh.service.AuditService auditService;
    private final FxRateRepository fxRateRepo;

    public AdminFinanceController(BankDepositRepository depositRepo, 
                                  MerchantWithdrawalRepository withdrawalRepo, 
                                  AgentWithdrawalRepository agentWithdrawalRepo,
                                  com.fastkesh.repository.DisputeRepository disputeRepo,
                                  com.fastkesh.service.DisputeService disputeService,
                                  LedgerService ledgerService,
                                  NotificationService notificationService,
                                  MerchantRepository merchantRepo,
                                  com.fastkesh.repository.AgentProfileRepository agentRepo,
                                  com.fastkesh.service.AuditService auditService,
                                  FxRateRepository fxRateRepo) {
        this.depositRepo = depositRepo;
        this.withdrawalRepo = withdrawalRepo;
        this.agentWithdrawalRepo = agentWithdrawalRepo;
        this.disputeRepo = disputeRepo;
        this.disputeService = disputeService;
        this.ledgerService = ledgerService;
        this.notificationService = notificationService;
        this.merchantRepo = merchantRepo;
        this.agentRepo = agentRepo;
        this.auditService = auditService;
        this.fxRateRepo = fxRateRepo;
    }

    // ── Agent Deposits (Bank Ingestion) ──────────────────────────────────────

    @GetMapping("/deposits")
    public List<BankDeposit> getAllDeposits() {
        return depositRepo.findAll();
    }

    @PostMapping("/deposits/{id}/approve")
    public ResponseEntity<?> approveDeposit(@PathVariable UUID id) {
        BankDeposit deposit = depositRepo.findById(id).orElseThrow();
        
        // Safety: Prevent double-crediting if already matched or approved
        if (deposit.getStatus() == DepositStatus.MATCHED || deposit.getStatus() == DepositStatus.APPROVED) {
            deposit.setStatus(DepositStatus.APPROVED);
            depositRepo.save(deposit);
            return ResponseEntity.ok(Map.of("message", "Deposit already processed and credited"));
        }

        deposit.setStatus(DepositStatus.APPROVED);
        deposit.setProcessedAt(LocalDateTime.now());
        depositRepo.save(deposit);

        // Credit the agent's ledger
        ledgerService.postManualEntry(
            deposit.getMatchedAgentId().toString(),
            deposit.getCurrency(),
            deposit.getAmount(),
            LedgerEntryType.CREDIT,
            AccountType.AGENT,
            "Approved float deposit: " + deposit.getBankTxnId()
        );

        auditService.log("APPROVE_BANK_DEPOSIT", "BANK_DEPOSIT", id.toString(),
                "Approved float deposit of " + deposit.getAmount() + " " + deposit.getCurrency() + " for agent: " + deposit.getMatchedAgentId());

        notifyAgent(deposit.getMatchedAgentId(), "Float deposit approved",
                NotificationService.amt(deposit.getAmount()) + " " + deposit.getCurrency() + " has been added to your float.",
                Notification.NotificationType.SUCCESS);

        return ResponseEntity.ok(Map.of("message", "Deposit approved successfully"));
    }

    @PostMapping("/deposits/{id}/reject")
    public ResponseEntity<?> rejectDeposit(@PathVariable UUID id, @RequestBody Map<String, String> body) {
        BankDeposit deposit = depositRepo.findById(id).orElseThrow();
        deposit.setStatus(DepositStatus.REJECTED);
        deposit.setRejectionReason(body.get("reason"));
        deposit.setProcessedAt(LocalDateTime.now());
        depositRepo.save(deposit);

        notifyAgent(deposit.getMatchedAgentId(), "Float deposit rejected",
                "Your " + NotificationService.amt(deposit.getAmount()) + " " + deposit.getCurrency() + " float top-up was rejected"
                        + (body.get("reason") == null || body.get("reason").isBlank() ? "." : ": " + body.get("reason")),
                Notification.NotificationType.WARNING);

        return ResponseEntity.ok(Map.of("message", "Deposit rejected"));
    }

    /** Best-effort in-app notification to an agent by profile id. */
    private void notifyAgent(UUID agentId, String title, String message, Notification.NotificationType type) {
        if (agentId == null) return;
        try {
            agentRepo.findById(agentId).ifPresent(a ->
                    notificationService.safeSend(a.getEmail(), title, message, type));
        } catch (RuntimeException ignored) { /* notification is best-effort */ }
    }

    // ── Merchant Withdrawals ────────────────────────────────────────────────

    @GetMapping("/withdrawals")
    public List<MerchantWithdrawal> getAllWithdrawals() {
        return withdrawalRepo.findAll();
    }

    @PostMapping("/withdrawals/{id}/approve")
    @org.springframework.transaction.annotation.Transactional
    public ResponseEntity<?> approveWithdrawal(@PathVariable UUID id) {
        MerchantWithdrawal w = withdrawalRepo.findById(id).orElseThrow();

        if (w.getStatus() != WithdrawalStatus.PENDING) {
            return ResponseEntity.badRequest().body(Map.of("error", "Withdrawal is not in PENDING state"));
        }

        // ── 1. Resolve live BDT/USD FX rate ─────────────────────────────────
        // IMPORTANT: We never fall back to a hardcoded rate. A stale rate would
        // silently under/over-pay merchants and agents. Fail loudly instead.
        BigDecimal bdtAmount  = w.getAmount();
        BigDecimal bdtPerUsd;
        try {
            var fxOpt = fxRateRepo.findByCurrencyAndIsActiveTrue("BDT");
            if (fxOpt.isEmpty()) {
                return ResponseEntity.status(503).body(Map.of(
                    "error", "No active BDT/USD FX rate configured. Please set a rate in Admin FX Rates before approving payouts."));
            }
            bdtPerUsd = fxOpt.get().getBaseRate().add(fxOpt.get().getSpread());
        } catch (Exception e) {
            log.error("Failed to resolve FX rate for withdrawal {}: {}", id, e.getMessage());
            return ResponseEntity.status(503).body(Map.of(
                "error", "Failed to resolve live FX rate: " + e.getMessage() + ". Approval blocked to prevent incorrect settlement."));
        }

        BigDecimal usdGross   = bdtAmount.divide(bdtPerUsd, 6, RoundingMode.HALF_UP);
        
        // ── 1.5. Dynamic Payout Fee Calculation ──────────────────────────────
        Merchant merchant = merchantRepo.findById(w.getMerchantId())
                .orElseThrow(() -> new RuntimeException("Merchant not found"));
        
        BigDecimal payoutFeeRate = merchant.getPayoutFeeRate() != null ? merchant.getPayoutFeeRate() : BigDecimal.ZERO;
        BigDecimal platformFee = usdGross.multiply(payoutFeeRate)
                .divide(new BigDecimal("100"), 6, RoundingMode.HALF_UP);
        
        BigDecimal usdNet     = usdGross.subtract(platformFee);

        // ── 2. Check merchant USD balance ────────────────────────────────────
        String merchantId = w.getMerchantId().toString();
        BigDecimal merchantUsd = ledgerService.getCurrentBalance(merchantId, "USD");
        if (merchantUsd.compareTo(usdGross) < 0) {
            return ResponseEntity.badRequest().body(Map.of(
                "error", "Insufficient merchant USD balance. Required: $" + usdGross.setScale(2, RoundingMode.HALF_UP)
                    + ", Available: $" + merchantUsd.setScale(2, RoundingMode.HALF_UP)));
        }

        // ── 3. Match available agent with sufficient BDT float ───────────────
        AgentProfile selectedAgent = agentRepo.findAll().stream()
            .filter(a -> a.getStatus() == AgentStatus.ACTIVE)
            .filter(a -> ledgerService.getCurrentBalance(a.getId().toString(), "BDT").compareTo(bdtAmount) >= 0)
            .findFirst().orElse(null);

        if (selectedAgent == null) {
            return ResponseEntity.badRequest().body(Map.of(
                "error", "No active agent has sufficient BDT float (" + bdtAmount + " BDT) to fulfill this payout"));
        }
        String agentId = selectedAgent.getId().toString();

        // ── REVERSE ATOMIC SWAP ──────────────────────────────────────────────
        // Entry 1: DEBIT Merchant USD (merchant funds the payout)
        ledgerService.postManualEntry(merchantId, "USD", usdGross,
            LedgerEntryType.DEBIT, AccountType.MERCHANT,
            "Customer payout: " + w.getAccountName() + " via " + w.getBankName());

        // Entry 2: DEBIT Agent BDT (agent delivers BDT cash to end-customer)
        ledgerService.postManualEntry(agentId, "BDT", bdtAmount,
            LedgerEntryType.DEBIT, AccountType.AGENT,
            "Cash delivered to customer: " + w.getAccountName() + " (" + w.getAccountNumber() + ")");

        // Entry 3: CREDIT Agent USD (agent's float replenished in USD)
        ledgerService.postManualEntry(agentId, "USD", usdNet,
            LedgerEntryType.CREDIT, AccountType.AGENT,
            "USD float replenishment for payout: " + w.getId());

        // Entry 4: CREDIT Platform USD (0.5% fee)
        ledgerService.postManualEntry("PLATFORM", "USD", platformFee,
            LedgerEntryType.CREDIT, AccountType.PLATFORM,
            "Platform fee on withdrawal: " + w.getId());

        // ── Update withdrawal record ─────────────────────────────────────────
        w.setStatus(WithdrawalStatus.APPROVED);
        w.setAssignedAgentId(selectedAgent.getId());
        w.setProcessedAt(LocalDateTime.now());
        w.setNotes("Agent: " + selectedAgent.getFullName()
            + " | Rate: " + bdtPerUsd + " BDT/USD"
            + " | Platform fee: $" + platformFee.setScale(4, RoundingMode.HALF_UP));
        withdrawalRepo.save(w);

        // ── Notify merchant ──────────────────────────────────────────────────
        merchantRepo.findById(w.getMerchantId()).ifPresent(m ->
            notificationService.send(m.getContactEmail(), "Payout Approved",
                "Your payout of ৳" + bdtAmount + " to " + w.getAccountName() + " is being processed.",
                Notification.NotificationType.SUCCESS));

        auditService.log("APPROVE_WITHDRAWAL", "MERCHANT_WITHDRAWAL", id.toString(),
            "Reverse swap: ৳" + bdtAmount + " BDT = $" + usdGross.setScale(2, RoundingMode.HALF_UP)
                + " USD via agent: " + selectedAgent.getFullName());

        return ResponseEntity.ok(Map.of(
            "message", "Payout approved. Reverse atomic swap completed.",
            "bdtAmount", bdtAmount,
            "usdEquivalent", usdGross.setScale(2, RoundingMode.HALF_UP),
            "platformFee", platformFee.setScale(4, RoundingMode.HALF_UP),
            "agentAssigned", selectedAgent.getFullName(),
            "fxRate", bdtPerUsd
        ));
    }

    @PostMapping("/withdrawals/{id}/reject")
    public ResponseEntity<?> rejectWithdrawal(@PathVariable UUID id, @RequestBody Map<String, String> body) {
        MerchantWithdrawal withdrawal = withdrawalRepo.findById(id).orElseThrow();
        
        withdrawal.setStatus(WithdrawalStatus.REJECTED);
        withdrawal.setNotes(body.get("reason"));
        withdrawal.setProcessedAt(LocalDateTime.now());
        withdrawalRepo.save(withdrawal);

        // Notify merchant
        merchantRepo.findById(withdrawal.getMerchantId()).ifPresent(m -> {
            notificationService.send(
                m.getContactEmail(),
                "Withdrawal Rejected",
                "Your withdrawal request was rejected. Reason: " + body.get("reason"),
                Notification.NotificationType.WARNING
            );
        });

        return ResponseEntity.ok(Map.of("message", "Withdrawal rejected"));
    }

    // ── Agent Withdrawals ───────────────────────────────────────────────────

    @GetMapping("/agent-withdrawals")
    public List<AgentWithdrawal> getAllAgentWithdrawals() {
        return agentWithdrawalRepo.findAll();
    }

    @PostMapping("/agent-withdrawals/{id}/approve")
    @org.springframework.transaction.annotation.Transactional
    public ResponseEntity<?> approveAgentWithdrawal(@PathVariable UUID id) {
        AgentWithdrawal w = agentWithdrawalRepo.findById(id).orElseThrow();
        
        if (w.getStatus() != WithdrawalStatus.PENDING) {
            return ResponseEntity.badRequest().body("Withdrawal is not pending");
        }

        // Check balance
        java.math.BigDecimal balance = ledgerService.getCurrentBalance(w.getAgentId().toString(), w.getCurrency());
        if (balance.compareTo(w.getAmount()) < 0) {
            return ResponseEntity.badRequest().body("Insufficient agent balance for withdrawal");
        }

        // Post DEBIT to ledger
        ledgerService.postManualEntry(
            w.getAgentId().toString(),
            w.getCurrency(),
            w.getAmount(),
            LedgerEntryType.DEBIT,
            AccountType.AGENT,
            "Withdrawal approved: " + w.getAccountDetails()
        );

        w.setStatus(WithdrawalStatus.APPROVED);
        w.setProcessedAt(LocalDateTime.now());
        agentWithdrawalRepo.save(w);

        // Notify agent
        agentRepo.findById(w.getAgentId()).ifPresent(a -> {
            notificationService.send(
                a.getEmail(),
                "Earnings Withdrawal Approved",
                "Your commission withdrawal of " + w.getAmount() + " " + w.getCurrency() + " has been approved.",
                Notification.NotificationType.SUCCESS
            );
        });

        return ResponseEntity.ok(w);
    }

    @PostMapping("/agent-withdrawals/{id}/reject")
    public ResponseEntity<?> rejectAgentWithdrawal(@PathVariable UUID id, @RequestBody Map<String, String> body) {
        AgentWithdrawal withdrawal = agentWithdrawalRepo.findById(id).orElseThrow();
        
        withdrawal.setStatus(WithdrawalStatus.REJECTED);
        withdrawal.setNotes(body.get("reason"));
        withdrawal.setProcessedAt(LocalDateTime.now());
        agentWithdrawalRepo.save(withdrawal);

        notifyAgent(withdrawal.getAgentId(), "Payout request declined",
                "Your $" + NotificationService.amt(withdrawal.getAmount()) + " commission payout was declined"
                        + (body.get("reason") == null || body.get("reason").isBlank() ? "." : ": " + body.get("reason")),
                Notification.NotificationType.WARNING);

        return ResponseEntity.ok(Map.of("message", "Agent withdrawal rejected"));
    }

    // ── Disputes ────────────────────────────────────────────────────────────

    @GetMapping("/disputes")
    public List<com.fastkesh.entity.Dispute> getAllDisputes() {
        return disputeRepo.findAll();
    }

    @PostMapping("/disputes/{id}/resolve")
    public ResponseEntity<?> resolveDispute(@PathVariable UUID id, @RequestBody Map<String, String> body) {
        com.fastkesh.entity.DisputeStatus status = com.fastkesh.entity.DisputeStatus.valueOf(body.get("status"));
        String notes = body.get("notes");
        
        com.fastkesh.entity.Dispute resolved = disputeService.resolveDispute(id, status, notes);
        
        auditService.log("RESOLVE_DISPUTE", "DISPUTE", id.toString(), 
                "Resolved dispute as " + status + ". Notes: " + notes);

        return ResponseEntity.ok(resolved);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // NEW IMPROVED FINANCE METHODS (Consolidated from Dashboard)
    // ─────────────────────────────────────────────────────────────────────────

    @PostMapping("/withdrawals/{id}/complete")
    @org.springframework.transaction.annotation.Transactional
    public ResponseEntity<?> completeWithdrawalManual(@PathVariable UUID id) {
        MerchantWithdrawal withdrawal = withdrawalRepo.findById(id).orElseThrow();
        withdrawal.setStatus(WithdrawalStatus.COMPLETED);
        withdrawal.setProcessedAt(LocalDateTime.now());
        withdrawalRepo.save(withdrawal);

        merchantRepo.findById(withdrawal.getMerchantId()).ifPresent(m ->
                notificationService.safeSend(m.getContactEmail(), "Payout completed",
                        "Your payout to " + withdrawal.getAccountName() + " has been sent.",
                        Notification.NotificationType.SUCCESS));

        return ResponseEntity.ok(Map.of("message", "Withdrawal marked as completed (funds sent)"));
    }

    @PostMapping("/agent-withdrawals/{id}/complete")
    @org.springframework.transaction.annotation.Transactional
    public ResponseEntity<?> completeAgentWithdrawalManual(@PathVariable UUID id) {
        AgentWithdrawal withdrawal = agentWithdrawalRepo.findById(id).orElseThrow();
        withdrawal.setStatus(WithdrawalStatus.COMPLETED);
        withdrawal.setProcessedAt(LocalDateTime.now());
        agentWithdrawalRepo.save(withdrawal);

        notifyAgent(withdrawal.getAgentId(), "Payout sent",
                "Your $" + NotificationService.amt(withdrawal.getAmount()) + " commission payout has been sent.",
                Notification.NotificationType.SUCCESS);

        return ResponseEntity.ok(Map.of("message", "Agent withdrawal marked as completed"));
    }
}
