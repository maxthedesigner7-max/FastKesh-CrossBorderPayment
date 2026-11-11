package com.fastkesh.service;

import com.fastkesh.entity.AgentProfile;
import com.fastkesh.entity.SightingStatus;
import com.fastkesh.entity.Transaction;
import com.fastkesh.entity.TransactionState;
import com.fastkesh.entity.WalletSighting;
import com.fastkesh.observability.OpsMetrics;
import com.fastkesh.repository.AgentProfileRepository;
import com.fastkesh.repository.TransactionRepository;
import com.fastkesh.repository.WalletSightingRepository;
import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * MatchingEngine — reconciles inbound {@link WalletSighting}s against open
 * transactions. One place, one rule, whichever rail produced the sighting.
 *
 * <p>Match rule for a sighting S against a transaction T:
 * <ul>
 *   <li>T is {@code ASSIGNED} or {@code PENDING_MATCH} and not past {@code expiresAt}</li>
 *   <li>T.assignedAgentId == S.agentId (when S carries an agent)</li>
 *   <li>T.localAmount == S.amount exactly (the per-intent amount offset makes this unique)</li>
 *   <li>and either T has no customerTrxId yet, or it equals S.trxId (case-insensitive)</li>
 * </ul>
 * Ranking: an explicit trxId match beats an amount-only match; then oldest T first.
 */
@Service
@RequiredArgsConstructor
public class MatchingEngine {

    private static final Logger log = LoggerFactory.getLogger(MatchingEngine.class);

    private final TransactionRepository txnRepo;
    private final WalletSightingRepository sightingRepo;
    private final AgentProfileRepository agentRepo;
    private final TransactionOrchestrator orchestrator;
    private final OpsMetrics metrics;
    private final EntityManager entityManager;

    // ── Ingest ────────────────────────────────────────────────────────────────

    /**
     * Persist an inbound event. Idempotent on (provider, trxId) — a re-posted SMS
     * or duplicate callback returns the row already stored. Never throws.
     */
    @Transactional
    public WalletSighting recordSighting(String source, String provider, String agentPhone,
                                        String walletIdentifier, String sender,
                                        String trxId, BigDecimal amount, String rawMessage) {
        return recordSighting(source, provider, agentPhone, walletIdentifier, sender, trxId, amount, rawMessage, null);
    }

    @Transactional
    public WalletSighting recordSighting(String source, String provider, String agentPhone,
                                        String walletIdentifier, String sender,
                                        String trxId, BigDecimal amount, String rawMessage, String reference) {
        Optional<WalletSighting> existing = sightingRepo.findByProviderAndTrxId(provider, trxId);
        if (existing.isPresent()) {
            return existing.get();
        }

        WalletSighting s = new WalletSighting();
        s.setSource(source);
        s.setProvider(provider);
        s.setWalletIdentifier(walletIdentifier);
        s.setSender(sender);
        s.setTrxId(trxId);
        s.setAmount(amount);
        s.setRawMessage(rawMessage);
        s.setReference(reference);

        if (agentPhone != null) {
            Optional<AgentProfile> agent = agentRepo.findByPhone(agentPhone);
            if (agent.isPresent()) {
                AgentProfile a = agent.get();
                s.setAgentId(a.getId());
                // A forwarded SMS proves the forwarder is alive — keep the heartbeat warm.
                a.setLastHeartbeat(LocalDateTime.now());
                agentRepo.save(a);
            } else {
                s.setStatus(SightingStatus.IGNORED);
                log.warn("[Matching] Sighting from unrecognised agent phone={} trxId={} — recorded as IGNORED",
                        agentPhone, trxId);
            }
        }

        try {
            WalletSighting saved = sightingRepo.save(s);
            metrics.sightingRecorded(source);
            return saved;
        } catch (DataIntegrityViolationException race) {
            // Concurrent insert of the same (provider, trxId) — return the winner.
            return sightingRepo.findByProviderAndTrxId(provider, trxId).orElseThrow(() -> race);
        }
    }

    /**
     * Try to match a freshly-recorded sighting to an open transaction.
     * @return true if it matched and the transaction was driven to completion.
     */
    @Transactional
    public boolean ingestSighting(UUID sightingId) {
        WalletSighting s = sightingRepo.findById(sightingId).orElse(null);
        if (s == null || s.getStatus() != SightingStatus.UNMATCHED) {
            return false;
        }

        // Official-API rail: the provider echoed the invoice / order id we sent — the
        // payment's own id (see ProviderPaymentController). The reference is
        // authoritative for *which* transaction, but the amount the provider actually
        // processed must still match what we asked for — a partial payment or a
        // mis-set amount must not credit the merchant in full.
        if (s.getReference() != null && !s.getReference().isBlank()) {
            Transaction t = txnRepo.findByProviderInvoice(s.getReference()).orElse(null);
            if (t == null || !isOpen(t)) {
                log.info("[Matching] API sighting {} reference={} has no open transaction", s.getId(), s.getReference());
                return false;
            }
            if (!amountWithinTolerance(t, s)) {
                log.warn("[Matching] API sighting {} reference={} amount {} != expected {} — NOT completing",
                        s.getId(), s.getReference(), s.getAmount(), t.getLocalAmount());
                metrics.sightingRejected("amount_mismatch");
                return false; // stays UNMATCHED — visible in the sightings monitor for an operator
            }
            return complete(t, s);
        }

        List<Transaction> candidates = (s.getAgentId() != null)
                ? txnRepo.findByAssignedAgentIdAndStateIn(s.getAgentId(),
                        List.of(TransactionState.ASSIGNED, TransactionState.PENDING_MATCH))
                : List.of();

        Optional<Transaction> best = candidates.stream()
                .filter(t -> isLive(t) && amountMatches(t, s) && trxIdCompatible(t, s))
                .min(rank(s));

        if (best.isEmpty()) {
            log.info("[Matching] sighting {} (agent={} amount={} trxId={}) has no open transaction yet",
                    s.getId(), s.getAgentId(), s.getAmount(), s.getTrxId());
            return false;
        }
        return complete(best.get(), s);
    }

    // ── Reverse: match an open transaction against sightings we already hold ───

    /**
     * Called when the customer says they have paid. Looks for a sighting that
     * already confirms this transaction; if none, the transaction stays
     * PENDING_MATCH and the sighting-arrival trigger / sweep will finish it.
     * @return true if a sighting matched and the swap completed.
     */
    @Transactional
    public boolean tryMatchTransaction(UUID transactionId) {
        Transaction t = txnRepo.findById(transactionId).orElse(null);
        if (t == null || !isOpen(t) || !isLive(t) || t.getAssignedAgentId() == null) {
            return false;
        }

        Optional<WalletSighting> best = sightingRepo
                .findByStatusAndAgentId(SightingStatus.UNMATCHED, t.getAssignedAgentId())
                .stream()
                .filter(s -> amountMatches(t, s) && trxIdCompatible(t, s))
                .min(Comparator
                        .comparing((WalletSighting s) -> trxIdExact(t, s) ? 0 : 1)
                        .thenComparing(WalletSighting::getSightedAt));

        return best.map(s -> complete(t, s)).orElse(false);
    }

    // ── Shared completion path ────────────────────────────────────────────────

    private boolean complete(Transaction t, WalletSighting s) {
        // The candidate was read without a lock. Lock the row and re-read it: if a
        // racing trigger (sweep, second SMS, agent, admin) completed or expired it
        // meanwhile, leave this sighting UNMATCHED rather than touching the ledger.
        entityManager.refresh(t, LockModeType.PESSIMISTIC_WRITE);
        if (!isOpen(t)) {
            log.info("[Matching] txn {} is no longer open ({}) — sighting {} left unmatched",
                    t.getId(), t.getState(), s.getId());
            return false;
        }
        if (t.getCustomerTrxId() == null || t.getCustomerTrxId().isBlank()) {
            t.setCustomerTrxId(s.getTrxId());
        }
        t.setSmsVerified(true);
        txnRepo.save(t);

        s.setStatus(SightingStatus.MATCHED);
        s.setMatchedTransactionId(t.getId());
        s.setMatchedAt(LocalDateTime.now());
        sightingRepo.save(s);

        try {
            orchestrator.verifyPayment(t.getId(), s.getTrxId(),
                    "SMS".equals(s.getSource()) ? "SMS_AUTO" : s.getSource());
            metrics.recordMatchLatency(s);
            metrics.sightingMatched(s.getSource());
            log.info("[Matching] MATCHED sighting {} -> txn {} (amount={} trxId={})",
                    s.getId(), t.getId(), s.getAmount(), s.getTrxId());
            return true;
        } catch (RuntimeException e) {
            // Already completed by a racing trigger, or a transient ledger error.
            log.warn("[Matching] sighting {} matched txn {} but verifyPayment failed: {}",
                    s.getId(), t.getId(), e.getMessage());
            return false;
        }
    }

    // ── Predicates ───────────────────────────────────────────────────────────

    private static boolean isOpen(Transaction t) {
        return t.getState() == TransactionState.ASSIGNED || t.getState() == TransactionState.PENDING_MATCH;
    }

    private static boolean isLive(Transaction t) {
        return isOpen(t) && (t.getExpiresAt() == null || t.getExpiresAt().isAfter(LocalDateTime.now()));
    }

    /** Official rail: the provider should have processed exactly what we asked for; allow ≤1 unit for rounding. */
    static final BigDecimal AMOUNT_TOLERANCE = new BigDecimal("1.00");

    static boolean amountWithinTolerance(Transaction t, WalletSighting s) {
        if (t.getLocalAmount() == null || s.getAmount() == null) return false;
        return t.getLocalAmount().subtract(s.getAmount()).abs().compareTo(AMOUNT_TOLERANCE) <= 0;
    }

    private static boolean amountMatches(Transaction t, WalletSighting s) {
        return t.getLocalAmount() != null && t.getLocalAmount().compareTo(s.getAmount()) == 0;
    }

    /** A live txn with no customer-supplied id yet is still eligible; a supplied id must match. */
    private static boolean trxIdCompatible(Transaction t, WalletSighting s) {
        String claimed = t.getCustomerTrxId();
        return claimed == null || claimed.isBlank() || claimed.equalsIgnoreCase(s.getTrxId());
    }

    private static boolean trxIdExact(Transaction t, WalletSighting s) {
        return t.getCustomerTrxId() != null && t.getCustomerTrxId().equalsIgnoreCase(s.getTrxId());
    }

    private static Comparator<Transaction> rank(WalletSighting s) {
        return Comparator
                .comparing((Transaction t) -> trxIdExact(t, s) ? 0 : 1)
                .thenComparing(Transaction::getCreatedAt);
    }
}
