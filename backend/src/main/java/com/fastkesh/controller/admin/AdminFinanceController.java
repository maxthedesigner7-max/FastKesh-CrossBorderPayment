package com.fastkesh.controller.admin;

import com.fastkesh.dto.response.PageResponse;
import com.fastkesh.entity.*;
import com.fastkesh.repository.AgentWithdrawalRepository;
import com.fastkesh.repository.BankDepositRepository;
import com.fastkesh.repository.FxRateRepository;
import com.fastkesh.repository.MerchantRepository;
import com.fastkesh.repository.MerchantWithdrawalRepository;
import com.fastkesh.service.LedgerService;
import com.fastkesh.service.NotificationService;
import com.fastkesh.util.Paging;
import com.fastkesh.util.Specs;
import com.fastkesh.util.Summaries;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.math.RoundingMode;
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
    private final com.fastkesh.repository.TransactionRepository txnRepo;
    private final com.fastkesh.service.LedgerLocks ledgerLocks;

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
                                  FxRateRepository fxRateRepo,
                                  com.fastkesh.repository.TransactionRepository txnRepo,
                                  com.fastkesh.service.LedgerLocks ledgerLocks) {
        this.txnRepo = txnRepo;
        this.ledgerLocks = ledgerLocks;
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

    private static final Sort NEWEST_FIRST = Sort.by(Sort.Direction.DESC, "createdAt");

    // ── Agent Deposits (Bank Ingestion) ──────────────────────────────────────

    /** Agent float deposits, newest first. {@code q}: agent reference or bank transaction id. */
    @GetMapping("/deposits")
    public PageResponse<BankDeposit> getAllDeposits(@RequestParam(required = false) Integer page,
                                                    @RequestParam(required = false) Integer size,
                                                    @RequestParam(required = false) String status,
                                                    @RequestParam(required = false) String q) {
        var spec = Specs.<BankDeposit>all(
                Specs.eq("status", Paging.parseEnum(DepositStatus.class, status, "status")),
                Specs.search(q, "agentReference", "bankTxnId"));
        return PageResponse.of(depositRepo.findAll(spec, Paging.of(page, size, NEWEST_FIRST)),
                Summaries.countsAndAmounts(depositRepo.summarizeByStatusAndCurrency()));
    }

    @PostMapping("/deposits/{id}/approve")
    @org.springframework.transaction.annotation.Transactional
    public ResponseEntity<?> approveDeposit(@PathVariable UUID id) {
        // Row lock: a double-click (or two admins) must not credit the float twice.
        BankDeposit deposit = depositRepo.findAndLockById(id).orElseThrow();

        if (deposit.getStatus() == DepositStatus.MATCHED || deposit.getStatus() == DepositStatus.APPROVED
                || deposit.getStatus() == DepositStatus.COMPLETED) {
            return ResponseEntity.ok(Map.of("message", "Deposit already processed and credited"));
        }
        if (deposit.getStatus() != DepositStatus.PENDING) {
            return conflict("Deposit is " + deposit.getStatus() + " — only a pending deposit can be approved");
        }
        if (deposit.getMatchedAgentId() == null) {
            return conflict("Deposit has no agent to credit — assign it from Reconciliation instead");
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
    @org.springframework.transaction.annotation.Transactional
    public ResponseEntity<?> rejectDeposit(@PathVariable UUID id, @RequestBody Map<String, String> body) {
        BankDeposit deposit = depositRepo.findAndLockById(id).orElseThrow();
        if (deposit.getStatus() != DepositStatus.PENDING) {
            // An approved deposit is already on the agent's float; flipping it to
            // REJECTED would leave the credit in place and let it be approved again.
            return conflict("Deposit is " + deposit.getStatus() + " — only a pending deposit can be rejected");
        }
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

    /** Merchant payouts to customers, newest first. {@code q}: recipient, account, merchant, reference or id. */
    @GetMapping("/withdrawals")
    public PageResponse<MerchantWithdrawal> getAllWithdrawals(@RequestParam(required = false) Integer page,
                                                              @RequestParam(required = false) Integer size,
                                                              @RequestParam(required = false) String status,
                                                              @RequestParam(required = false) String q) {
        var spec = Specs.<MerchantWithdrawal>all(
                Specs.eq("status", Paging.parseEnum(WithdrawalStatus.class, status, "status")),
                Specs.search(q, "accountName", "accountNumber", "merchantName", "externalId", "id"));
        return PageResponse.of(withdrawalRepo.findAll(spec, Paging.of(page, size, NEWEST_FIRST)),
                Summaries.countsAndAmounts(withdrawalRepo.summarizeByStatusAndCurrency()));
    }

    @PostMapping("/withdrawals/{id}/approve")
    @org.springframework.transaction.annotation.Transactional
    public ResponseEntity<?> approveWithdrawal(@PathVariable UUID id) {
        MerchantWithdrawal w = withdrawalRepo.findAndLockById(id).orElseThrow();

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

        String merchantId = w.getMerchantId().toString();

        // ── 2. Match available agent with sufficient BDT float ───────────────
        // One query picks the active agent with the most BDT float that covers this
        // payout (was: load every agent, then a balance read per agent).
        AgentProfile selectedAgent = agentRepo.findActiveWithFloat("BDT", bdtAmount, 1).stream()
            .findFirst().flatMap(agentRepo::findById).orElse(null);

        if (selectedAgent == null) {
            return ResponseEntity.badRequest().body(Map.of(
                "error", "No active agent has sufficient BDT float (" + bdtAmount + " BDT) to fulfill this payout"));
        }
        String agentId = selectedAgent.getId().toString();

        // ── REVERSE ATOMIC SWAP ──────────────────────────────────────────────
        // Every entry carries the withdrawal's reference so a later reject can
        // reverse exactly these four (see rejectWithdrawal).
        String ref = merchantWithdrawalRef(w.getId());

        // Entry 1: DEBIT Merchant USD (merchant funds the payout). Checked against
        // the ledger under the merchant lock — two approvals for one merchant can't
        // both spend the same balance. Nothing has been posted yet, so a refusal can
        // be answered here.
        try {
            ledgerService.debitIfFunded(AccountType.MERCHANT, merchantId, "USD", usdGross, BigDecimal.ZERO,
                "Customer payout: " + w.getAccountName() + " via " + w.getBankName(), ref);
        } catch (com.fastkesh.exception.InsufficientFundsException e) {
            return ResponseEntity.badRequest().body(Map.of(
                "error", "Insufficient merchant USD balance. Required: $" + usdGross.setScale(2, RoundingMode.HALF_UP)
                    + ", Available: $" + e.getAvailable().setScale(2, RoundingMode.DOWN)));
        }

        // Entry 2: DEBIT Agent BDT (agent delivers BDT cash to end-customer). If a
        // concurrent payout took this agent's BDT meanwhile, this refuses and the
        // whole approval rolls back — entry 1 included.
        ledgerService.debitIfFunded(AccountType.AGENT, agentId, "BDT", bdtAmount, BigDecimal.ZERO,
            "Cash delivered to customer: " + w.getAccountName() + " (" + w.getAccountNumber() + ")", ref);

        // Entry 3: CREDIT Agent USD (agent's float replenished in USD)
        ledgerService.postManualEntry(agentId, "USD", usdNet,
            LedgerEntryType.CREDIT, AccountType.AGENT,
            "USD float replenishment for payout: " + w.getId(), ref);

        // Entry 4: CREDIT Platform USD (payout fee)
        ledgerService.postManualEntry("PLATFORM", "USD", platformFee,
            LedgerEntryType.CREDIT, AccountType.PLATFORM,
            "Platform fee on withdrawal: " + w.getId(), ref);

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
    @org.springframework.transaction.annotation.Transactional
    public ResponseEntity<?> rejectWithdrawal(@PathVariable UUID id, @RequestBody Map<String, String> body) {
        MerchantWithdrawal withdrawal = withdrawalRepo.findAndLockById(id).orElseThrow();

        if (withdrawal.getStatus() == WithdrawalStatus.APPROVED) {
            // The reverse swap already moved money (merchant USD out, agent BDT out,
            // agent USD + platform fee in). Undo exactly those entries.
            try {
                ledgerService.reverseByReference(merchantWithdrawalRef(id), "payout rejected");
            } catch (IllegalStateException e) {
                return conflict("This payout was approved before automatic reversal existed and must be "
                        + "reversed manually in the ledger: " + e.getMessage());
            }
        } else if (withdrawal.getStatus() != WithdrawalStatus.PENDING) {
            return conflict("Withdrawal is " + withdrawal.getStatus() + " and can no longer be rejected");
        }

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

    /** Agent commission payouts, newest first. {@code q}: agent name or id. */
    @GetMapping("/agent-withdrawals")
    public PageResponse<AgentWithdrawal> getAllAgentWithdrawals(@RequestParam(required = false) Integer page,
                                                                @RequestParam(required = false) Integer size,
                                                                @RequestParam(required = false) String status,
                                                                @RequestParam(required = false) String q) {
        var spec = Specs.<AgentWithdrawal>all(
                Specs.eq("status", Paging.parseEnum(WithdrawalStatus.class, status, "status")),
                Specs.search(q, "agentName", "agentId"));
        return PageResponse.of(agentWithdrawalRepo.findAll(spec, Paging.of(page, size, NEWEST_FIRST)),
                Summaries.countsAndAmounts(agentWithdrawalRepo.summarizeByStatusAndCurrency()));
    }

    @PostMapping("/agent-withdrawals/{id}/approve")
    @org.springframework.transaction.annotation.Transactional
    public ResponseEntity<?> approveAgentWithdrawal(@PathVariable UUID id) {
        AgentWithdrawal w = agentWithdrawalRepo.findAndLockById(id).orElseThrow();
        
        if (w.getStatus() != WithdrawalStatus.PENDING) {
            return ResponseEntity.badRequest().body("Withdrawal is not pending");
        }

        // USD float promised to the agent's open payments can't be withdrawn: those
        // payments complete against it. Take the float-allocation lock so no payment
        // can be assigned this float while the withdrawal spends it, then debit under
        // the agent lock against the ledger balance less those promises.
        BigDecimal committed = BigDecimal.ZERO;
        if ("USD".equalsIgnoreCase(w.getCurrency())) {
            ledgerLocks.lockAgentFloatAllocation();
            committed = txnRepo.floatHeldByAgent(w.getAgentId());
        }
        try {
            ledgerService.debitIfFunded(AccountType.AGENT, w.getAgentId().toString(), w.getCurrency(), w.getAmount(),
                committed, "Withdrawal approved: " + w.getAccountDetails(), agentWithdrawalRef(w.getId()));
        } catch (com.fastkesh.exception.InsufficientFundsException e) {
            return ResponseEntity.badRequest().body(Map.of("error", "Insufficient agent balance for withdrawal: "
                    + e.getAvailable().setScale(2, RoundingMode.DOWN) + " " + w.getCurrency() + " can be withdrawn"
                    + (committed.signum() > 0 ? " (the rest backs the agent's open payments)" : "") + "."));
        }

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
    @org.springframework.transaction.annotation.Transactional
    public ResponseEntity<?> rejectAgentWithdrawal(@PathVariable UUID id, @RequestBody Map<String, String> body) {
        AgentWithdrawal withdrawal = agentWithdrawalRepo.findAndLockById(id).orElseThrow();

        if (withdrawal.getStatus() == WithdrawalStatus.APPROVED) {
            // Approval debited the agent; give it back.
            try {
                ledgerService.reverseByReference(agentWithdrawalRef(id), "payout declined");
            } catch (IllegalStateException e) {
                return conflict("This payout was approved before automatic reversal existed and must be "
                        + "reversed manually in the ledger: " + e.getMessage());
            }
        } else if (withdrawal.getStatus() != WithdrawalStatus.PENDING) {
            return conflict("Withdrawal is " + withdrawal.getStatus() + " and can no longer be rejected");
        }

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

    /** Disputes, newest first. {@code q}: merchant, transaction reference or reason. */
    @GetMapping("/disputes")
    public PageResponse<com.fastkesh.entity.Dispute> getAllDisputes(@RequestParam(required = false) Integer page,
                                                                    @RequestParam(required = false) Integer size,
                                                                    @RequestParam(required = false) String status,
                                                                    @RequestParam(required = false) String q) {
        var spec = Specs.<com.fastkesh.entity.Dispute>all(
                Specs.eq("status", Paging.parseEnum(com.fastkesh.entity.DisputeStatus.class, status, "status")),
                Specs.search(q, "merchantName", "transactionExternalId", "reason"));
        return PageResponse.of(disputeRepo.findAll(spec, Paging.of(page, size, NEWEST_FIRST)),
                Summaries.counts(disputeRepo.countByStatus()));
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
        MerchantWithdrawal withdrawal = withdrawalRepo.findAndLockById(id).orElseThrow();
        if (withdrawal.getStatus() != WithdrawalStatus.APPROVED) {
            // PENDING -> COMPLETED would skip the reverse swap entirely.
            return conflict("Withdrawal is " + withdrawal.getStatus() + " — approve it before marking it completed");
        }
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
        AgentWithdrawal withdrawal = agentWithdrawalRepo.findAndLockById(id).orElseThrow();
        if (withdrawal.getStatus() != WithdrawalStatus.APPROVED) {
            // PENDING -> COMPLETED would pay out without ever debiting the agent.
            return conflict("Withdrawal is " + withdrawal.getStatus() + " — approve it before marking it completed");
        }
        withdrawal.setStatus(WithdrawalStatus.COMPLETED);
        withdrawal.setProcessedAt(LocalDateTime.now());
        agentWithdrawalRepo.save(withdrawal);

        notifyAgent(withdrawal.getAgentId(), "Payout sent",
                "Your $" + NotificationService.amt(withdrawal.getAmount()) + " commission payout has been sent.",
                Notification.NotificationType.SUCCESS);

        return ResponseEntity.ok(Map.of("message", "Agent withdrawal marked as completed"));
    }

    // ── helpers ─────────────────────────────────────────────────────────────

    static String merchantWithdrawalRef(UUID id) { return "merchant-withdrawal:" + id; }

    static String agentWithdrawalRef(UUID id) { return "agent-withdrawal:" + id; }

    private static ResponseEntity<Map<String, String>> conflict(String message) {
        return ResponseEntity.status(org.springframework.http.HttpStatus.CONFLICT).body(Map.of("error", message));
    }
}
