package com.fastkesh.service;

import com.fastkesh.entity.*;
import com.fastkesh.repository.TransactionRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

/**
 * TransactionOrchestrator — The state machine controller.
 *
 * Manages the full lifecycle:
 *   INIT → ASSIGNED → VERIFIED → COMPLETED
 *                 ↓         ↓
 *              EXPIRED   DISPUTED
 *
 * The "Atomic Swap" (VERIFIED → COMPLETED) is the critical path.
 * It calls LedgerService.postAtomicSwap() which posts all 5 ledger
 * entries in ONE irreversible database transaction.
 */
@SuppressWarnings("all")
@Service
public class TransactionOrchestrator {

    private static final Logger log = LoggerFactory.getLogger(TransactionOrchestrator.class);

    private final TransactionRepository txnRepo;
    private final AgentMatchingService matchingService;
    private final FxRateService fxService;
    private final LedgerService ledgerService;
    private final MerchantService merchantService;
    private final com.fastkesh.repository.AgentProfileRepository agentRepo;

    @Value("${app.payment-page.base-url:http://localhost:8080/pay}")
    private String paymentPageBaseUrl;

    public TransactionOrchestrator(TransactionRepository txnRepo,
                                   AgentMatchingService matchingService,
                                   FxRateService fxService,
                                   LedgerService ledgerService,
                                   MerchantService merchantService,
                                   com.fastkesh.repository.AgentProfileRepository agentRepo) {
        this.txnRepo = txnRepo;
        this.matchingService = matchingService;
        this.fxService = fxService;
        this.ledgerService = ledgerService;
        this.merchantService = merchantService;
        this.agentRepo = agentRepo;
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Step 1: INIT — Create transaction and generate payment page
    // ─────────────────────────────────────────────────────────────────────────

    @Transactional
    public Transaction initiateTransaction(String externalId, UUID merchantId,
                                           BigDecimal usdAmount, String targetCurrency,
                                           String metadata, String redirectUrl, String callbackUrl) {
        log.info("🚀 [Orchestrator] INIT — externalId={} merchant={} amount={} {}",
                externalId, merchantId, usdAmount, targetCurrency);

        // Idempotency: return existing if already created
        return txnRepo.findByExternalId(externalId).orElseGet(() -> {
            // Calculate FX
            BigDecimal localAmount = fxService.calculateLocalAmount(usdAmount, targetCurrency);
            BigDecimal spread = fxService.getSpreadUsd(usdAmount, targetCurrency);
            FxRate rate = fxService.getActiveRate(targetCurrency);

            // Build transaction
            Transaction txn = new Transaction();
            txn.setExternalId(externalId);
            txn.setMerchantId(merchantId);
            txn.setUsdAmount(usdAmount);
            txn.setTargetCurrency(targetCurrency);
            txn.setLocalAmount(localAmount);
            txn.setFxRate(rate.getEffectiveRate());
            txn.setSpread(spread);
            txn.setState(TransactionState.INIT);
            txn.setPaymentPageToken(UUID.randomUUID().toString());
            txn.setMetadata(metadata);
            txn.setRedirectUrl(redirectUrl);
            txn.setCallbackUrl(callbackUrl);
            txn.setExpiresAt(LocalDateTime.now().plusMinutes(30));

            Transaction saved = txnRepo.save(txn);

            // Auto-assign agent
            try {
                return assignAgent(saved.getId());
            } catch (Exception e) {
                log.warn("⚠️  [Orchestrator] Created INIT txn but no agent available: {}", e.getMessage());
                return saved;
            }
        });
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Step 2: ASSIGNED — Match agent to transaction
    // ─────────────────────────────────────────────────────────────────────────

    @Transactional
    public Transaction assignAgent(UUID transactionId) {
        Transaction txn = getTransaction(transactionId);
        assertState(txn, TransactionState.INIT, TransactionState.ASSIGNED);

        if (txn.getState() == TransactionState.ASSIGNED) return txn; // Already assigned

        AgentProfile agent = matchingService
                .findBestAgent(txn.getTargetCurrency(), txn.getUsdAmount())
                .orElseThrow(() -> new IllegalStateException(
                        "No available agent for " + txn.getUsdAmount() + " USD in " + txn.getTargetCurrency()));

        txn.setAssignedAgentId(agent.getId());
        txn.setState(TransactionState.ASSIGNED);
        Transaction saved = txnRepo.save(txn);

        log.info("✅ [Orchestrator] ASSIGNED — txn={} → agent={}", transactionId, agent.getFullName());
        return saved;
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Step 3: VERIFIED — Agent confirms local receipt
    // ─────────────────────────────────────────────────────────────────────────

    @Transactional
    public Transaction verifyPayment(UUID transactionId, String providerReference, String provider) {
        Transaction txn = getTransaction(transactionId);
        assertState(txn, TransactionState.ASSIGNED, TransactionState.VERIFIED, TransactionState.EXPIRED);

        txn.setProviderReference(providerReference);
        txn.setProvider(provider);
        txn.setState(TransactionState.VERIFIED);
        Transaction saved = txnRepo.save(txn);

        log.info("✅ [Orchestrator] VERIFIED — txn={} provider={} ref={}", transactionId, provider, providerReference);

        // Trigger the atomic swap immediately
        return completeTransaction(saved.getId());
    }

    @Transactional
    public void verifyViaSms(String agentPhone, String trxId, BigDecimal amount) {
        log.info("📡 [Orchestrator] SMS Match Attempt — agent={} trxId={} amount={}", agentPhone, trxId, amount);

        AgentProfile agent = agentRepo.findByPhone(agentPhone)
                .orElseThrow(() -> new RuntimeException("Agent phone not recognized: " + agentPhone));

        // Find transactions for this agent where customer entered this TrxID
        List<Transaction> candidates = txnRepo.findByAssignedAgentIdAndCustomerTrxId(agent.getId(), trxId);

        for (Transaction txn : candidates) {
            if (txn.getState() == TransactionState.ASSIGNED || txn.getState() == TransactionState.VERIFIED) {
                // 🛡️ Check if transaction has expired
                if (txn.getExpiresAt().isBefore(LocalDateTime.now())) {
                    log.warn("⏰ [Orchestrator] SMS matched but txn={} has expired", txn.getId());
                    continue;
                }
                // Verify amount match
                if (txn.getLocalAmount().compareTo(amount) == 0) {
                    log.info("⚡ [Orchestrator] AUTO-VERIFY — SMS matched txn={}", txn.getId());
                    txn.setSmsVerified(true);
                    verifyPayment(txn.getId(), trxId, "SMS_AUTO");
                    return;
                }
            }
        }
        log.warn("⚠️  [Orchestrator] SMS received but no matching ASSIGNED transaction found for trxId={}", trxId);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Step 4: COMPLETED — The Atomic Swap ⚡
    // ─────────────────────────────────────────────────────────────────────────

    @Transactional
    public Transaction completeTransaction(UUID transactionId) {
        Transaction txn = getTransaction(transactionId);
        
        // 🛡️ Guard against already completed or expired transactions
        if (txn.getState() == TransactionState.COMPLETED) {
            log.info("ℹ️ [Orchestrator] txn={} already COMPLETED, skipping.", transactionId);
            return txn;
        }
        if (txn.getState() == TransactionState.EXPIRED) {
            log.info("🔓 [Orchestrator] ADMIN OVERRIDE: Manually completing EXPIRED txn={}", transactionId);
            // We allow it to proceed if triggered manually
        } else {
            assertState(txn, TransactionState.VERIFIED);
        }

        // ⚡ THE HEARTBEAT: post all 5 ledger entries atomically
        ledgerService.postAtomicSwap(txn);

        txn.setState(TransactionState.COMPLETED);
        txn.setCompletedAt(LocalDateTime.now());
        Transaction saved = txnRepo.save(txn);

        log.info("🎉 [Orchestrator] COMPLETED — txn={} merchant={}", transactionId, txn.getMerchantId());

        // Fire merchant webhook asynchronously
        merchantService.notifyMerchant(txn);

        // Update Agent Success Score (+0.01)
        if (txn.getAssignedAgentId() != null) {
            agentRepo.findById(txn.getAssignedAgentId()).ifPresent(agent -> {
                BigDecimal newScore = agent.getSuccessScore().add(BigDecimal.valueOf(0.01));
                agent.setSuccessScore(newScore.min(BigDecimal.valueOf(1.0)));
                agentRepo.save(agent);
            });
        }

        return saved;
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Scheduled: Expire stale ASSIGNED transactions
    // ─────────────────────────────────────────────────────────────────────────

    @Scheduled(fixedDelay = 60_000) // every 60 seconds
    @Transactional
    public void expireStaleTransactions() {
        // 1. Expire stale ASSIGNED transactions (with penalty)
        List<Transaction> staleAssigned = txnRepo.findByStateAndExpiresAtBefore(
                TransactionState.ASSIGNED, LocalDateTime.now());

        if (!staleAssigned.isEmpty()) {
            log.info("⏰ [Orchestrator] Expiring {} stale ASSIGNED transactions", staleAssigned.size());
            staleAssigned.forEach(txn -> {
                txn.setState(TransactionState.EXPIRED);
                txn.setFailureReason("Agent did not confirm within time window");
                txnRepo.save(txn);
                
                // Penalize Agent Success Score (-0.05)
                if (txn.getAssignedAgentId() != null) {
                    agentRepo.findById(txn.getAssignedAgentId()).ifPresent(agent -> {
                        BigDecimal newScore = agent.getSuccessScore().subtract(BigDecimal.valueOf(0.05));
                        agent.setSuccessScore(newScore.max(BigDecimal.ZERO));
                        agentRepo.save(agent);
                        log.info("   📉 Penalized agent={} score={}", agent.getFullName(), agent.getSuccessScore());
                    });
                }
                log.info("   ⏰ Expired ASSIGNED txn={}", txn.getId());
            });
        }

        // 2. Expire stale INIT transactions (no penalty, just cleanup)
        List<Transaction> staleInit = txnRepo.findByStateAndExpiresAtBefore(
                TransactionState.INIT, LocalDateTime.now());
        
        if (!staleInit.isEmpty()) {
            log.info("⏰ [Orchestrator] Expiring {} stale INIT transactions", staleInit.size());
            staleInit.forEach(txn -> {
                txn.setState(TransactionState.EXPIRED);
                txn.setFailureReason("Customer did not proceed or no agent was found in time");
                txnRepo.save(txn);
                log.info("   ⏰ Expired INIT txn={}", txn.getId());
            });
        }
    }

    public Transaction getTransaction(UUID id) {
        return txnRepo.findById(id)
                .orElseThrow(() -> new com.fastkesh.exception.EntityNotFoundException("Transaction not found: " + id));
    }

    public Transaction getTransactionByToken(String token) {
        return txnRepo.findByPaymentPageToken(token)
                .orElseThrow(() -> new com.fastkesh.exception.EntityNotFoundException("Payment not found for token: " + token));
    }

    public String getPaymentPageUrl(Transaction txn) {
        return paymentPageBaseUrl + "/" + txn.getPaymentPageToken();
    }

    private void assertState(Transaction txn, TransactionState... allowed) {
        for (TransactionState s : allowed) {
            if (txn.getState() == s) return;
        }
        throw new IllegalStateException(
                "Invalid state transition: txn=" + txn.getId() + " is in " + txn.getState());
    }
}
