package com.fastkesh.service;

import com.fastkesh.entity.*;
import com.fastkesh.exception.EntityNotFoundException;
import com.fastkesh.repository.AgentProfileRepository;
import com.fastkesh.repository.TransactionRepository;
import com.fastkesh.util.AfterCommit;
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
    private final NotificationService notificationService;
    private final WebhookUrlPolicy webhookUrlPolicy;
    private final LedgerLocks ledgerLocks;

    @Value("${app.payment-page.base-url:http://localhost:8080/pay}")
    private String paymentPageBaseUrl;

    // ── Step 1: INIT — create transaction and generate the payment page ──────

    @Transactional
    public Transaction initiateTransaction(String externalId, UUID merchantId,
                                           BigDecimal usdAmount, String targetCurrency,
                                           String metadata, String redirectUrl, String callbackUrl) {
        log.info("[Orchestrator] INIT externalId={} merchant={} amount={} {}",
                externalId, merchantId, usdAmount, targetCurrency);

        // Money moves only for an ACTIVE merchant — not before KYB approval, not while suspended.
        MerchantService.requireActive(merchantService.findById(merchantId));

        // callbackUrl is a webhook target chosen per payment — same rules as the merchant's webhook.
        String callback = callbackUrl == null || callbackUrl.isBlank() ? null : callbackUrl.trim();
        String redirect = redirectUrl == null || redirectUrl.isBlank() ? null : redirectUrl.trim();
        webhookUrlPolicy.validate(callback);

        // Idempotent per merchant: repeating an externalId returns that merchant's
        // existing payment. Another merchant's identical reference is a separate payment.
        return txnRepo.findByMerchantIdAndExternalId(merchantId, externalId).orElseGet(() -> {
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
            txn.setRedirectUrl(redirect);
            txn.setCallbackUrl(callback);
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

    /**
     * Assigning the payment is what reserves its share of the agent's float: from
     * here until it completes or expires, the matcher counts it against that agent.
     */
    @Transactional
    public Transaction assignAgent(UUID transactionId) {
        Transaction txn = getTransaction(transactionId);
        assertState(txn, TransactionState.INIT, TransactionState.ASSIGNED);

        if (txn.getState() == TransactionState.ASSIGNED) return txn;

        AgentProfile agent = matchingService
                .reserveAgent(txn.getTargetCurrency(), txn.getUsdAmount())
                .orElseThrow(() -> new IllegalStateException(
                        "No available agent for " + txn.getUsdAmount() + " USD in " + txn.getTargetCurrency()));

        txn.setAssignedAgentId(agent.getId());
        txn.setState(TransactionState.ASSIGNED);
        Transaction saved = txnRepo.save(txn);

        log.info("[Orchestrator] ASSIGNED txn={} -> agent={}", transactionId, agent.getFullName());

        notificationService.safeSend(agent.getEmail(), "New transaction to fulfil",
                "You've been assigned a " + NotificationService.amt(saved.getLocalAmount()) + " "
                        + saved.getTargetCurrency() + " payout. Confirm it once the customer has the funds.",
                Notification.NotificationType.INFO);

        return saved;
    }

    // ── Step 3: VERIFIED — agent confirms local receipt ────────────────────

    @Transactional
    public Transaction verifyPayment(UUID transactionId, String providerReference, String provider) {
        Transaction txn = lockTransaction(transactionId);
        assertState(txn, TransactionState.ASSIGNED, TransactionState.PENDING_MATCH,
                TransactionState.VERIFIED, TransactionState.EXPIRED);

        if (txn.getState() == TransactionState.EXPIRED) {
            // Admin override of an expired payment: it holds no float any more, and
            // re-opening it must not race an assignment promising that float elsewhere.
            ledgerLocks.lockAgentFloatAllocation();
        }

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
        Transaction txn = lockTransaction(transactionId);

        if (txn.getState() == TransactionState.COMPLETED) {
            log.info("[Orchestrator] txn={} already COMPLETED, skipping", transactionId);
            return txn;
        }
        if (txn.getState() == TransactionState.EXPIRED) {
            log.info("[Orchestrator] admin override: manually completing EXPIRED txn={}", transactionId);
            // An expired payment no longer holds float, so completing it spends float
            // that may since have been promised to another payment. Take the allocation
            // lock so no assignment can promise it concurrently; the swap then refuses
            // if the agent's uncommitted float can't cover this payment.
            ledgerLocks.lockAgentFloatAllocation();
        } else {
            assertState(txn, TransactionState.VERIFIED);
        }

        ledgerService.postAtomicSwap(txn);

        txn.setState(TransactionState.COMPLETED);
        txn.setCompletedAt(LocalDateTime.now());
        Transaction saved = txnRepo.save(txn);

        log.info("[Orchestrator] COMPLETED txn={} merchant={}", transactionId, txn.getMerchantId());

        // After commit: never announce a completion that could still roll back.
        AfterCommit.run(() -> merchantService.notifyMerchant(txn));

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
        LocalDateTime now = LocalDateTime.now();

        // ASSIGNED past its window — the agent never confirmed. Penalise the agent.
        expireBatch(txnRepo.findIdsByStateAndExpiresAtBefore(TransactionState.ASSIGNED, now),
                TransactionState.ASSIGNED, now, "Agent did not confirm within time window", true);

        // PENDING_MATCH past its window — the customer said they paid but no sighting
        // confirmed it. No agent penalty.
        expireBatch(txnRepo.findIdsByStateAndExpiresAtBefore(TransactionState.PENDING_MATCH, now),
                TransactionState.PENDING_MATCH, now, "No matching payment was received within the time window", false);

        // INIT past its window — customer never proceeded, or no agent was found.
        expireBatch(txnRepo.findIdsByStateAndExpiresAtBefore(TransactionState.INIT, now),
                TransactionState.INIT, now, "Customer did not proceed or no agent was found in time", false);
    }

    private void expireBatch(List<UUID> candidateIds, TransactionState expected, LocalDateTime now,
                             String reason, boolean penaliseAgent) {
        if (candidateIds.isEmpty()) return;
        log.info("[Orchestrator] expiring up to {} stale transactions ({})", candidateIds.size(), reason);
        for (UUID id : candidateIds) {
            // Re-read under the row lock: a matcher/agent may have completed it since
            // the unlocked scan, and blindly saving a stale copy would flip a
            // COMPLETED (already credited) payment to EXPIRED and fire payment.failed.
            Transaction txn = lockTransaction(id);
            if (txn.getState() != expected || txn.getExpiresAt() == null || !txn.getExpiresAt().isBefore(now)) {
                continue;
            }
            txn.setState(TransactionState.EXPIRED);
            txn.setFailureReason(reason);
            txnRepo.save(txn);

            if (penaliseAgent && txn.getAssignedAgentId() != null) {
                agentRepo.findById(txn.getAssignedAgentId()).ifPresent(agent -> {
                    agent.setSuccessScore(agent.getSuccessScore().subtract(BigDecimal.valueOf(0.05)).max(BigDecimal.ZERO));
                    agentRepo.save(agent);
                    log.info("[Orchestrator] penalized agent={} score={}", agent.getFullName(), agent.getSuccessScore());
                });
            }

            log.info("[Orchestrator] expired txn={}", txn.getId());
            AfterCommit.run(() -> {
                try {
                    merchantService.notifyMerchant(txn, "payment.failed");
                } catch (RuntimeException e) {
                    log.warn("[Orchestrator] payment.failed webhook for txn {} failed: {}", txn.getId(), e.getMessage());
                }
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

    /** Row-locked read for state transitions; must run inside a transaction. */
    private Transaction lockTransaction(UUID id) {
        return txnRepo.findAndLockById(id)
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
