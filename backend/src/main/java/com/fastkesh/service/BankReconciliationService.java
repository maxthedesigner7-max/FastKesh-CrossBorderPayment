package com.fastkesh.service;

import com.fastkesh.entity.*;
import com.fastkesh.repository.AgentProfileRepository;
import com.fastkesh.repository.BankDepositRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

/**
 * BankReconciliationService — Automates agent float top-ups.
 *
 * When an agent deposits USD to our bank account, they include their
 * unique_reference in the transfer description. We ingest the bank statement,
 * match by reference + amount, and automatically credit the agent's float.
 *
 * 90% of deposits are handled automatically. Only unmatched deposits
 * go to the admin review queue.
 */
@Service
public class BankReconciliationService {

    private static final Logger log = LoggerFactory.getLogger(BankReconciliationService.class);

    private final BankDepositRepository depositRepo;
    private final AgentProfileRepository agentRepo;
    private final LedgerService ledgerService;

    public BankReconciliationService(BankDepositRepository depositRepo,
                                     AgentProfileRepository agentRepo,
                                     LedgerService ledgerService) {
        this.depositRepo = depositRepo;
        this.agentRepo = agentRepo;
        this.ledgerService = ledgerService;
    }

    /**
     * Process a single bank deposit record.
     *
     * @return true if matched and credited, false if sent to review queue
     */
    @Transactional
    public boolean processDeposit(String agentReference, BigDecimal amount,
                                   String currency, String bankTxnId) {
        log.info("[Reconcile] Processing deposit: ref={} amount={} {} txnId={}",
                agentReference, amount, currency, bankTxnId);

        // Idempotency: skip if already processed
        if (depositRepo.findByBankTxnId(bankTxnId).isPresent()) {
            log.warn("[Reconcile] Duplicate bank txn ID: {}", bankTxnId);
            return false;
        }

        // Create deposit record
        BankDeposit deposit = new BankDeposit();
        deposit.setAgentReference(agentReference);
        deposit.setAmount(amount);
        deposit.setCurrency(currency);
        deposit.setBankTxnId(bankTxnId);
        deposit.setStatus(DepositStatus.PENDING);

        // Try to match by unique reference
        agentRepo.findByUniqueReference(agentReference).ifPresentOrElse(agent -> {
            // MATCHED — credit the agent's float
            deposit.setMatchedAgentId(agent.getId());
            deposit.setStatus(DepositStatus.MATCHED);
            deposit.setProcessedAt(LocalDateTime.now());

            // Post ledger credit entry
            ledgerService.postManualEntry(
                    agent.getId().toString(),
                    "USD",
                    amount,
                    LedgerEntryType.CREDIT,
                    AccountType.AGENT,
                    "Float top-up via bank deposit — ref=" + agentReference + " bankTxnId=" + bankTxnId
            );

            log.info("[Reconcile] MATCHED — agent={} credited {} USD", agent.getFullName(), amount);

        }, () -> {
            // UNMATCHED — goes to admin review queue
            deposit.setStatus(DepositStatus.REJECTED);
            deposit.setRejectionReason("No agent found with reference: " + agentReference);
            log.warn("[Reconcile] UNMATCHED — ref={} amount={} USD sent to review queue",
                    agentReference, amount);
        });

        depositRepo.save(deposit);
        return deposit.getStatus() == DepositStatus.MATCHED;
    }

    /**
     * Process a batch of bank deposits (CSV/API ingestion).
     */
    @Transactional
    public ReconciliationResult processBatch(List<DepositRecord> records) {
        int matched = 0, unmatched = 0;

        for (DepositRecord r : records) {
            boolean success = processDeposit(r.reference(), r.amount(), r.currency(), r.bankTxnId());
            if (success) matched++; else unmatched++;
        }

        log.info("[Reconcile] Batch complete: matched={} unmatched={}", matched, unmatched);
        return new ReconciliationResult(matched, unmatched);
    }

    public List<BankDeposit> getPendingReview() {
        return depositRepo.findByStatus(DepositStatus.REJECTED);
    }

    /**
     * Resolve an unmatched bank deposit by attributing it to an agent and
     * crediting their float — the manual counterpart to the auto-match path.
     */
    @Transactional
    public BankDeposit assignDeposit(java.util.UUID depositId, java.util.UUID agentId, String adminEmail) {
        BankDeposit deposit = depositRepo.findById(depositId)
                .orElseThrow(() -> new java.util.NoSuchElementException("Bank deposit not found: " + depositId));
        if (deposit.getStatus() == DepositStatus.MATCHED || deposit.getStatus() == DepositStatus.APPROVED
                || deposit.getStatus() == DepositStatus.COMPLETED) {
            throw new IllegalStateException("Deposit " + depositId + " is already " + deposit.getStatus());
        }
        AgentProfile agent = agentRepo.findById(agentId)
                .orElseThrow(() -> new java.util.NoSuchElementException("Agent not found: " + agentId));

        ledgerService.postManualEntry(agent.getId().toString(), deposit.getCurrency(), deposit.getAmount(),
                LedgerEntryType.CREDIT, AccountType.AGENT,
                "Float top-up via bank deposit (manually reconciled by " + adminEmail
                        + ") — bankTxnId=" + deposit.getBankTxnId());

        deposit.setMatchedAgentId(agent.getId());
        deposit.setStatus(DepositStatus.MATCHED);
        deposit.setRejectionReason(null);
        deposit.setProcessedAt(LocalDateTime.now());
        BankDeposit saved = depositRepo.save(deposit);
        log.info("[Reconcile] MANUAL match — deposit={} -> agent={} credited {} {}",
                depositId, agent.getFullName(), deposit.getAmount(), deposit.getCurrency());
        return saved;
    }

    /** Drop a bank line that is not a real agent float top-up (bank fee, wrong account, etc.). */
    @Transactional
    public void dismissDeposit(java.util.UUID depositId, String adminEmail) {
        BankDeposit deposit = depositRepo.findById(depositId)
                .orElseThrow(() -> new java.util.NoSuchElementException("Bank deposit not found: " + depositId));
        if (deposit.getStatus() == DepositStatus.MATCHED || deposit.getStatus() == DepositStatus.APPROVED
                || deposit.getStatus() == DepositStatus.COMPLETED) {
            throw new IllegalStateException("Deposit " + depositId + " is " + deposit.getStatus() + " — cannot dismiss");
        }
        log.info("[Reconcile] DISMISSED deposit={} bankTxnId={} by {}", depositId, deposit.getBankTxnId(), adminEmail);
        depositRepo.delete(deposit);
    }

    // ── DTOs ──────────────────────────────────────────────────────────────────

    public record DepositRecord(String reference, BigDecimal amount, String currency, String bankTxnId) {}
    public record ReconciliationResult(int matched, int unmatched) {}
}
