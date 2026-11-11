package com.fastkesh.service;

import com.fastkesh.crypto.TronClient;
import com.fastkesh.entity.AccountType;
import com.fastkesh.entity.LedgerEntryType;
import com.fastkesh.entity.Merchant;
import com.fastkesh.entity.MerchantSettlementConfig;
import com.fastkesh.entity.Notification;
import com.fastkesh.entity.PayoutRequest;
import com.fastkesh.entity.PayoutStatus;
import com.fastkesh.repository.MerchantRepository;
import com.fastkesh.repository.MerchantSettlementConfigRepository;
import com.fastkesh.repository.PayoutRequestRepository;
import com.fastkesh.util.AfterCommit;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.NoSuchElementException;
import java.util.UUID;

/**
 * PayoutService — the crypto-settlement state machine.
 *
 * <pre>
 *   REQUESTED --auto/admin--> APPROVED --broadcast--> SUBMITTED --confirm--> CONFIRMED
 *       |                        |                         |
 *    REJECTED                 FAILED  <-------- FAILED (revert / timeout)
 * </pre>
 *
 * The merchant's USD ledger is debited when a request is created (a reserve) and
 * credited back on FAILED / REJECTED. On CONFIRMED the debit stands.
 *
 * <p>Concurrency: a merchant's requests are serialised on the merchant row (the
 * reserve can't overdraw the balance), and every status change takes the payout
 * row lock (an admin reject and the broadcast job can't both act on one payout).
 */
@Service
@RequiredArgsConstructor
public class PayoutService {

    private static final Logger log = LoggerFactory.getLogger(PayoutService.class);

    private final PayoutRequestRepository payoutRepo;
    private final MerchantSettlementConfigRepository configRepo;
    private final LedgerService ledgerService;
    private final MerchantService merchantService;
    private final MerchantRepository merchantRepo;
    private final NotificationService notificationService;
    private final TronClient tron;

    /** In-app notification to the merchant's portal login. Never throws into the caller. */
    private void notifyMerchant(PayoutRequest pr, String title, String message, Notification.NotificationType type) {
        try {
            merchantRepo.findById(pr.getMerchantId()).ifPresent(m ->
                    notificationService.safeSend(m.getContactEmail(), title, message, type));
        } catch (RuntimeException e) {
            log.warn("[Payout] merchant notify failed for {}: {}", pr.getId(), e.getMessage());
        }
    }

    private static String usd(BigDecimal v) {
        return "$" + (v == null ? "0" : v.setScale(2, java.math.RoundingMode.HALF_UP).toPlainString());
    }

    @Value("${app.crypto.settlement.min-usd:10}")
    private BigDecimal minUsd;

    @Value("${app.crypto.settlement.auto-approve-below-usd:200}")
    private BigDecimal autoApproveBelow;

    @Value("${app.crypto.settlement.auto-approve-daily-usd:200}")
    private BigDecimal autoApproveDailyLimit;

    @Value("${app.crypto.settlement.mode:auto}")
    private String settlementMode;

    /** manual = the operator pays out from their own wallet and records the tx hash. */
    public boolean isManualSettlement() {
        return "manual".equalsIgnoreCase(settlementMode);
    }

    // ── Merchant: create ─────────────────────────────────────────────────────

    @Transactional
    public PayoutRequest request(UUID merchantId, BigDecimal amountUsd, String toAddressOverride, String idempotencyKey) {
        String idemKey = (idempotencyKey != null && !idempotencyKey.isBlank()) ? idempotencyKey : null;
        if (idemKey != null) {
            var existing = payoutRepo.findByMerchantIdAndIdempotencyKey(merchantId, idemKey);
            if (existing.isPresent()) return existing.get();
        }

        if (amountUsd == null || amountUsd.signum() <= 0) {
            throw new IllegalArgumentException("amount must be positive");
        }

        // One settlement request per merchant at a time: the status check, the
        // idempotency re-check, the balance check + reserve and the auto-approval
        // allowance below all run under the merchant row lock, so concurrent
        // requests queue up and each one sees the requests before it.
        Merchant merchant = merchantRepo.findAndLockById(merchantId)
                .orElseThrow(() -> new NoSuchElementException("merchant not found: " + merchantId));
        MerchantService.requireActive(merchant);
        if (idemKey != null) {
            var existing = payoutRepo.findByMerchantIdAndIdempotencyKey(merchantId, idemKey);
            if (existing.isPresent()) return existing.get();
        }

        MerchantSettlementConfig cfg = configRepo.findById(merchantId).orElse(null);
        BigDecimal floor = (cfg != null && cfg.getMinPayoutUsd() != null) ? cfg.getMinPayoutUsd().max(minUsd) : minUsd;
        if (amountUsd.compareTo(floor) < 0) {
            throw new IllegalArgumentException("amount is below the minimum settlement of " + floor + " USD");
        }

        String toAddress = (toAddressOverride != null && !toAddressOverride.isBlank())
                ? toAddressOverride.trim()
                : (cfg != null ? cfg.getPayoutAddress() : null);
        if (toAddress == null || toAddress.isBlank()) {
            throw new IllegalArgumentException("no settlement address — pass 'address' or set one in the settlement config");
        }
        if (!(toAddress.startsWith("T") && toAddress.length() >= 30 && toAddress.length() <= 40)) {
            throw new IllegalArgumentException("address does not look like a TRON (TRC20) address");
        }

        // Reserve — debit the merchant's USD now, checked against the ledger (never the
        // cache) under the merchant lock, so the same balance can't be spent twice.
        // Refuses with "insufficient balance" (400).
        ledgerService.debitIfFunded(AccountType.MERCHANT, merchantId.toString(), "USD", amountUsd,
                BigDecimal.ZERO, "Settlement reserve", null);

        PayoutRequest pr = new PayoutRequest();
        pr.setMerchantId(merchantId);
        pr.setAmountUsd(amountUsd);
        pr.setAmountToken(amountUsd); // USDT ~ USD, 1:1
        pr.setToAddress(toAddress);
        pr.setNetwork("TRON");
        pr.setIdempotencyKey(idemKey);
        pr.setStatus(PayoutStatus.REQUESTED);

        if (qualifiesForAutoApproval(merchantId, amountUsd)) {
            pr.setStatus(PayoutStatus.APPROVED);
            pr.setApprovedBy("auto");
            pr.setApprovedAt(LocalDateTime.now());
        }

        pr = payoutRepo.save(pr);
        log.info("[Payout] {} created: {} USD -> {} ({})", pr.getId(), amountUsd, toAddress, pr.getStatus());

        if (pr.getStatus() == PayoutStatus.REQUESTED) {
            notificationService.notifyAdmins("Settlement request",
                    usd(amountUsd) + " settlement is awaiting review.", Notification.NotificationType.INFO);
            notifyMerchant(pr, "Settlement requested",
                    "Your " + usd(amountUsd) + " settlement is under review.", Notification.NotificationType.INFO);
        } else {
            notifyMerchant(pr, "Settlement queued",
                    "Your " + usd(amountUsd) + " settlement was auto-approved and is being sent.",
                    Notification.NotificationType.INFO);
        }
        return pr;
    }

    /**
     * Small settlements skip review — but splitting a large one into small ones must
     * not: the merchant's auto-approved total over the last 24 hours, this request
     * included, must stay within the daily allowance. Runs under the merchant lock.
     */
    private boolean qualifiesForAutoApproval(UUID merchantId, BigDecimal amountUsd) {
        if (amountUsd.compareTo(autoApproveBelow) >= 0) return false;
        BigDecimal recent = payoutRepo.sumAutoApprovedSince(merchantId, LocalDateTime.now().minusHours(24));
        BigDecimal soFar = recent != null ? recent : BigDecimal.ZERO;
        return soFar.add(amountUsd).compareTo(autoApproveDailyLimit) <= 0;
    }

    // ── Admin: approve / reject ──────────────────────────────────────────────

    @Transactional
    public PayoutRequest approve(UUID id, String adminEmail) {
        PayoutRequest pr = lockPayout(id);
        if (pr.getStatus() != PayoutStatus.REQUESTED) {
            throw new IllegalStateException("payout is " + pr.getStatus() + ", cannot approve");
        }
        pr.setStatus(PayoutStatus.APPROVED);
        pr.setApprovedBy(adminEmail);
        pr.setApprovedAt(LocalDateTime.now());
        payoutRepo.save(pr);
        notifyMerchant(pr, "Settlement approved",
                "Your " + usd(pr.getAmountUsd()) + " settlement was approved and is being sent.",
                Notification.NotificationType.SUCCESS);
        return pr;
    }

    @Transactional
    public PayoutRequest reject(UUID id, String adminEmail, String reason) {
        PayoutRequest pr = lockPayout(id);
        if (pr.getStatus() != PayoutStatus.REQUESTED && pr.getStatus() != PayoutStatus.APPROVED) {
            throw new IllegalStateException("payout is " + pr.getStatus() + ", cannot reject");
        }
        reverse(pr, PayoutStatus.REJECTED,
                (reason == null || reason.isBlank() ? "declined" : reason) + " (by " + adminEmail + ")");
        return pr;
    }

    /**
     * Manual settlement: the operator sent the USDT from their own wallet and is
     * recording it. Moves an APPROVED (or stuck SUBMITTED) payout straight to
     * CONFIRMED with the given on-chain tx hash and fires {@code payout.completed}.
     * The USD reserve debit stands — the funds have left the platform.
     */
    @Transactional
    public PayoutRequest markPaid(UUID id, String txHash, String adminEmail) {
        PayoutRequest pr = lockPayout(id);
        if (pr.getStatus() != PayoutStatus.APPROVED && pr.getStatus() != PayoutStatus.SUBMITTED) {
            throw new IllegalStateException(
                    "payout is " + pr.getStatus() + " — only an APPROVED or SUBMITTED payout can be marked paid");
        }
        if (txHash == null || txHash.isBlank()) {
            throw new IllegalArgumentException("txHash is required — paste the on-chain transaction hash");
        }
        pr.setTxHash(txHash.trim());
        if (pr.getBroadcastAt() == null) pr.setBroadcastAt(LocalDateTime.now());
        pr.setStatus(PayoutStatus.CONFIRMED);
        pr.setConfirmedAt(LocalDateTime.now());
        payoutRepo.save(pr);
        log.info("[Payout] {} CONFIRMED manually by {} tx={}", pr.getId(), adminEmail, pr.getTxHash());
        AfterCommit.run(() -> merchantService.notifyPayout(pr, "payout.completed"));
        notifyMerchant(pr, "Settlement paid",
                usd(pr.getAmountUsd()) + " USDT has been sent to your wallet. Tx: " + shortHash(pr.getTxHash()),
                Notification.NotificationType.SUCCESS);
        return pr;
    }

    private static String shortHash(String h) {
        if (h == null || h.length() <= 14) return h;
        return h.substring(0, 8) + "…" + h.substring(h.length() - 4);
    }

    // ── Jobs: broadcast APPROVED, confirm SUBMITTED ──────────────────────────

    @Transactional
    public void broadcast(UUID id) {
        PayoutRequest pr = lockPayout(id);
        if (pr.getStatus() != PayoutStatus.APPROVED) return;
        try {
            String txHash = tron.submitUsdtTransfer(pr.getToAddress(), pr.getAmountToken());
            pr.setTxHash(txHash);
            pr.setStatus(PayoutStatus.SUBMITTED);
            pr.setBroadcastAt(LocalDateTime.now());
            payoutRepo.save(pr);
            log.info("[Payout] {} SUBMITTED tx={}", pr.getId(), txHash);
        } catch (RuntimeException e) {
            log.warn("[Payout] {} broadcast failed: {}", pr.getId(), e.getMessage());
            reverse(pr, PayoutStatus.FAILED, "broadcast failed: " + e.getMessage());
        }
    }

    @Transactional
    public void confirm(UUID id) {
        PayoutRequest pr = lockPayout(id);
        if (pr.getStatus() != PayoutStatus.SUBMITTED || pr.getTxHash() == null) return;

        TronClient.TxStatus st = tron.getStatus(pr.getTxHash());
        switch (st.state()) {
            case CONFIRMED -> {
                pr.setStatus(PayoutStatus.CONFIRMED);
                pr.setConfirmations(st.confirmations());
                pr.setConfirmedAt(LocalDateTime.now());
                payoutRepo.save(pr);
                log.info("[Payout] {} CONFIRMED ({} confs)", pr.getId(), st.confirmations());
                AfterCommit.run(() -> merchantService.notifyPayout(pr, "payout.completed"));
                notifyMerchant(pr, "Settlement paid",
                        usd(pr.getAmountUsd()) + " USDT has been sent to your wallet. Tx: " + shortHash(pr.getTxHash()),
                        Notification.NotificationType.SUCCESS);
            }
            case FAILED -> {
                log.warn("[Payout] {} on-chain FAILED: {}", pr.getId(), st.detail());
                reverse(pr, PayoutStatus.FAILED, "on-chain: " + st.detail());
            }
            case PENDING -> {
                if (pr.getConfirmations() != st.confirmations()) {
                    pr.setConfirmations(st.confirmations());
                    payoutRepo.save(pr);
                }
            }
        }
    }

    List<PayoutRequest> byStatus(PayoutStatus s) {
        return payoutRepo.findByStatusOrderByCreatedAtAsc(s);
    }

    // ── Views ───────────────────────────────────────────────────────────────

    public List<PayoutRequest> forMerchant(UUID merchantId) {
        return payoutRepo.findByMerchantIdOrderByCreatedAtDesc(merchantId);
    }

    public BigDecimal reserved(UUID merchantId) {
        BigDecimal r = payoutRepo.reservedForMerchant(merchantId);
        return r != null ? r : BigDecimal.ZERO;
    }

    public PayoutRequest load(UUID id) {
        return payoutRepo.findById(id).orElseThrow(() -> new NoSuchElementException("payout not found: " + id));
    }

    /** Row-locked read for a status change — held until the caller's transaction ends. */
    private PayoutRequest lockPayout(UUID id) {
        return payoutRepo.findAndLockById(id).orElseThrow(() -> new NoSuchElementException("payout not found: " + id));
    }

    // ── internals ───────────────────────────────────────────────────────────

    /**
     * Move a non-terminal payout to {@code terminal} (FAILED or REJECTED) and
     * credit the USD reserve back to the merchant. Guarded so the reserve can
     * never be credited twice.
     */
    private void reverse(PayoutRequest pr, PayoutStatus terminal, String reason) {
        if (pr.getStatus() == PayoutStatus.CONFIRMED
                || pr.getStatus() == PayoutStatus.FAILED
                || pr.getStatus() == PayoutStatus.REJECTED) {
            log.warn("[Payout] {} already {}, not reversing again", pr.getId(), pr.getStatus());
            return;
        }
        pr.setStatus(terminal);
        pr.setFailureReason(reason);
        payoutRepo.save(pr);
        ledgerService.postManualEntry(pr.getMerchantId().toString(), "USD", pr.getAmountUsd(),
                LedgerEntryType.CREDIT, AccountType.MERCHANT, "Settlement reversal (" + terminal + ")");
        log.info("[Payout] {} {} — reserve credited back: {}", pr.getId(), terminal, reason);
        AfterCommit.run(() -> merchantService.notifyPayout(pr, "payout.failed"));
        String verb = terminal == PayoutStatus.REJECTED ? "declined" : "failed";
        notifyMerchant(pr, "Settlement " + verb,
                "Your " + usd(pr.getAmountUsd()) + " settlement was " + verb
                        + " and the amount is back in your available balance.",
                Notification.NotificationType.WARNING);
    }
}
