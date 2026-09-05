package com.fastkesh.service;

import com.fastkesh.entity.*;
import com.fastkesh.exception.EntityNotFoundException;
import com.fastkesh.repository.AgentProfileRepository;
import com.fastkesh.repository.TransactionRepository;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

/**
 * TransactionOrchestrator — the transaction-lifecycle state machine.
 *
 * <pre>
 *   INIT -> ASSIGNED -> VERIFIED -> COMPLETED
 *                 |          |
 *              EXPIRED    DISPUTED
 * </pre>
 *
 * The VERIFIED -> COMPLETED step calls {@link LedgerService#postAtomicSwap} which
 * posts all ledger entries in one database transaction.
 */
@Service
@RequiredArgsConstructor
public class TransactionOrchestrator {

    private static final Logger log = LoggerFactory.getLogger(TransactionOrchestrator.class);

    private final TransactionRepository txnRepo;
    private final AgentMatchingService matchingService;
    private final FxRateService fxService;
    private final LedgerService ledgerService;
    private final MerchantService merchantService;
    private final AgentProfileRepository agentRepo;

    @Value("${app.payment-page.base-url:http://localhost:8080/pay}")
    private String paymentPageBaseUrl;

    // ── Step 1: INIT — create transaction and generate the payment page ──────

    @Transactional
    public Transaction initiateTransaction(String externalId, UUID merchantId,
                                           BigDecimal usdAmount, String targetCurrency,
                                           String metadata, String redirectUrl, String callbackUrl) {
        log.info("[Orchestrator] INIT externalId={} merchant={} amount={} {}",
                externalId, merchantId, usdAmount, targetCurrency);

        // Idempotent: a repeated externalId returns the existing transaction.
        return txnRepo.findByExternalId(externalId).orElseGet(() -> {
            BigDecimal localAmount = uniqueLocalAmount(
                    fxService.calculateLocalAmount(usdAmount, targetCurrency), externalId);
            BigDecimal spread = fxService.getSpreadUsd(usdAmount, targetCurrency);
            FxRate rate = fxService.getActiveRate(targetCurrency);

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

            try {
                return assignAgent(saved.getId());
            } catch (Exception e) {
                log.warn("[Orchestrator] Created INIT txn but no agent available: {}", e.getMessage());
                return saved;
            }
        });
    }

    // ── Step 2: ASSIGNED — match an agent to the transaction ────────────────

    @Transactional
    public Transaction assignAgent(UUID transactionId) {
        Transaction txn = getTransaction(transactionId);
        assertState(txn, TransactionState.INIT, TransactionState.ASSIGNED);

        if (txn.getState() == TransactionState.ASSIGNED) return txn;

        AgentProfile agent = matchingService
                .findBestAgent(txn.getTargetCurrency(), txn.getUsdAmount())
                .orElseThrow(() -> new IllegalStateException(
                        "No available agent for " + txn.getUsdAmount() + " USD in " + txn.getTargetCurrency()));

        txn.setAssignedAgentId(agent.getId());
        txn.setState(TransactionState.ASSIGNED);
        Transaction saved = txnRepo.save(txn);

        log.info("[Orchestrator] ASSIGNED txn={} -> agent={}", transactionId, agent.getFullName());
        return saved;
    }

    // ── Step 3: VERIFIED — agent confirms local receipt ────────────────────

    @Transactional
    public Transaction verifyPayment(UUID transactionId, String providerReference, String provider) {
        Transaction txn = getTransaction(transactionId);
        assertState(txn, TransactionState.ASSIGNED, TransactionState.PENDING_MATCH,
                TransactionState.VERIFIED, TransactionState.EXPIRED);

        txn.setProviderReference(providerReference);
        txn.setProvider(provider);
        txn.setState(TransactionState.VERIFIED);
        Transaction saved = txnRepo.save(txn);

        log.info("[Orchestrator] VERIFIED txn={} provider={} ref={}", transactionId, provider, providerReference);

        return completeTransaction(saved.getId());
    }

    // SMS auto-verification now lives in MatchingEngine, which reconciles every
    // rail's inbound events against open transactions via the wallet_sightings log.

    // ── Step 4: COMPLETED — the atomic swap ────────────────────────────────

    @Transactional
    public Transaction completeTransaction(UUID transactionId) {
        Transaction txn = getTransaction(transactionId);

        if (txn.getState() == TransactionState.COMPLETED) {
            log.info("[Orchestrator] txn={} already COMPLETED, skipping", transactionId);
            return txn;
        }
        if (txn.getState() == TransactionState.EXPIRED) {
            log.info("[Orchestrator] admin override: manually completing EXPIRED txn={}", transactionId);
        } else {
            assertState(txn, TransactionState.VERIFIED);
        }

        ledgerService.postAtomicSwap(txn);

        txn.setState(TransactionState.COMPLETED);
        txn.setCompletedAt(LocalDateTime.now());
        Transaction saved = txnRepo.save(txn);

        log.info("[Orchestrator] COMPLETED txn={} merchant={}", transactionId, txn.getMerchantId());

        merchantService.notifyMerchant(txn);

        if (txn.getAssignedAgentId() != null) {
            agentRepo.findById(txn.getAssignedAgentId()).ifPresent(agent -> {
                BigDecimal newScore = agent.getSuccessScore().add(BigDecimal.valueOf(0.01));
                agent.setSuccessScore(newScore.min(BigDecimal.valueOf(1.0)));
                agentRepo.save(agent);
            });
        }

        return saved;
    }

    // ── Scheduled: expire stale transactions ──────────────────────────────

    @Scheduled(fixedDelay = 60_000)
    @Transactional
    public void expireStaleTransactions() {
        List<Transaction> staleAssigned = txnRepo.findByStateAndExpiresAtBefore(
                TransactionState.ASSIGNED, LocalDateTime.now());

        if (!staleAssigned.isEmpty()) {
            log.info("[Orchestrator] expiring {} stale ASSIGNED transactions", staleAssigned.size());
            staleAssigned.forEach(txn -> {
                txn.setState(TransactionState.EXPIRED);
                txn.setFailureReason("Agent did not confirm within time window");
                txnRepo.save(txn);

                if (txn.getAssignedAgentId() != null) {
                    agentRepo.findById(txn.getAssignedAgentId()).ifPresent(agent -> {
                        BigDecimal newScore = agent.getSuccessScore().subtract(BigDecimal.valueOf(0.05));
                        agent.setSuccessScore(newScore.max(BigDecimal.ZERO));
                        agentRepo.save(agent);
                        log.info("[Orchestrator] penalized agent={} score={}", agent.getFullName(), agent.getSuccessScore());
                    });
                }
                log.info("[Orchestrator] expired ASSIGNED txn={}", txn.getId());
            });
        }

        // PENDING_MATCH past its window: the customer said they paid but no sighting
        // ever confirmed it. Expire without penalising the agent.
        List<Transaction> stalePending = txnRepo.findByStateAndExpiresAtBefore(
                TransactionState.PENDING_MATCH, LocalDateTime.now());

        if (!stalePending.isEmpty()) {
            log.info("[Orchestrator] expiring {} stale PENDING_MATCH transactions", stalePending.size());
            stalePending.forEach(txn -> {
                txn.setState(TransactionState.EXPIRED);
                txn.setFailureReason("No matching payment was received within the time window");
                txnRepo.save(txn);
                log.info("[Orchestrator] expired PENDING_MATCH txn={}", txn.getId());
            });
        }

        List<Transaction> staleInit = txnRepo.findByStateAndExpiresAtBefore(
                TransactionState.INIT, LocalDateTime.now());

        if (!staleInit.isEmpty()) {
            log.info("[Orchestrator] expiring {} stale INIT transactions", staleInit.size());
            staleInit.forEach(txn -> {
                txn.setState(TransactionState.EXPIRED);
                txn.setFailureReason("Customer did not proceed or no agent was found in time");
                txnRepo.save(txn);
                log.info("[Orchestrator] expired INIT txn={}", txn.getId());
            });
        }
    }

    /**
     * Give each live payment a distinct local amount so a bank SMS can be matched
     * on amount alone even before the customer types a transaction id: round the
     * FX figure up to whole BDT, then add a deterministic 1..99 paisa marker
     * derived from the externalId.
     */
    static BigDecimal uniqueLocalAmount(BigDecimal fxAmount, String externalId) {
        BigDecimal whole = fxAmount.setScale(0, RoundingMode.CEILING);
        int marker = 1 + Math.floorMod(externalId.hashCode(), 99); // 1..99
        return whole.add(BigDecimal.valueOf(marker, 2));           // whole.MM
    }

    public Transaction getTransaction(UUID id) {
        return txnRepo.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Transaction not found: " + id));
    }

    public Transaction getTransactionByToken(String token) {
        return txnRepo.findByPaymentPageToken(token)
                .orElseThrow(() -> new EntityNotFoundException("Payment not found for token: " + token));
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
