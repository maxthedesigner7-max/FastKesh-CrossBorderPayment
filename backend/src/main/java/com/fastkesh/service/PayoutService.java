package com.fastkesh.service;

import com.fastkesh.crypto.TronClient;
import com.fastkesh.entity.AccountType;
import com.fastkesh.entity.LedgerEntryType;
import com.fastkesh.entity.MerchantSettlementConfig;
import com.fastkesh.entity.PayoutRequest;
import com.fastkesh.entity.PayoutStatus;
import com.fastkesh.repository.MerchantSettlementConfigRepository;
import com.fastkesh.repository.PayoutRequestRepository;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DataIntegrityViolationException;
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
 */
@Service
@RequiredArgsConstructor
public class PayoutService {

    private static final Logger log = LoggerFactory.getLogger(PayoutService.class);

    private final PayoutRequestRepository payoutRepo;
    private final MerchantSettlementConfigRepository configRepo;
    private final LedgerService ledgerService;
    private final MerchantService merchantService;
    private final TronClient tron;

    @Value("${app.crypto.settlement.min-usd:10}")
    private BigDecimal minUsd;

    @Value("${app.crypto.settlement.auto-approve-below-usd:200}")
    private BigDecimal autoApproveBelow;

    @Value("${app.crypto.settlement.mode:auto}")
    private String settlementMode;

    /** manual = the operator pays out from their own wallet and records the tx hash. */
    public boolean isManualSettlement() {
        return "manual".equalsIgnoreCase(settlementMode);
    }

    // ── Merchant: create ─────────────────────────────────────────────────────

    @Transactional
    public PayoutRequest request(UUID merchantId, BigDecimal amountUsd, String toAddressOverride, String idempotencyKey) {
        if (idempotencyKey != null && !idempotencyKey.isBlank()) {
            var existing = payoutRepo.findByMerchantIdAndIdempotencyKey(merchantId, idempotencyKey);
            if (existing.isPresent()) return existing.get();
        }

        if (amountUsd == null || amountUsd.signum() <= 0) {
            throw new IllegalArgumentException("amount must be positive");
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

        BigDecimal available = ledgerService.getCurrentBalance(merchantId.toString(), "USD");
        if (amountUsd.compareTo(available) > 0) {
            throw new IllegalArgumentException("insufficient balance: available " + available + " USD, requested " + amountUsd);
        }

        // Reserve — debit the merchant USD ledger now so the balance can't be double-spent.
        ledgerService.postManualEntry(merchantId.toString(), "USD", amountUsd,
                LedgerEntryType.DEBIT, AccountType.MERCHANT, "Settlement reserve");

        PayoutRequest pr = new PayoutRequest();
        pr.setMerchantId(merchantId);
        pr.setAmountUsd(amountUsd);
        pr.setAmountToken(amountUsd); // USDT ~ USD, 1:1
        pr.setToAddress(toAddress);
        pr.setNetwork("TRON");
        pr.setIdempotencyKey((idempotencyKey != null && !idempotencyKey.isBlank()) ? idempotencyKey : null);
        pr.setStatus(PayoutStatus.REQUESTED);

        if (amountUsd.compareTo(autoApproveBelow) < 0) {
            pr.setStatus(PayoutStatus.APPROVED);
            pr.setApprovedBy("auto");
            pr.setApprovedAt(LocalDateTime.now());
        }

        try {
            pr = payoutRepo.save(pr);
        } catch (DataIntegrityViolationException race) {
            // Concurrent insert with the same idempotency key — return the winner, undo our reserve.
            ledgerService.postManualEntry(merchantId.toString(), "USD", amountUsd,
                    LedgerEntryType.CREDIT, AccountType.MERCHANT, "Settlement reserve reversal (dup)");
            return payoutRepo.findByMerchantIdAndIdempotencyKey(merchantId, idempotencyKey).orElseThrow(() -> race);
        }
        log.info("[Payout] {} created: {} USD -> {} ({})", pr.getId(), amountUsd, toAddress, pr.getStatus());
        return pr;
    }

    // ── Admin: approve / reject ──────────────────────────────────────────────

    @Transactional
    public PayoutRequest approve(UUID id, String adminEmail) {
        PayoutRequest pr = load(id);
        if (pr.getStatus() != PayoutStatus.REQUESTED) {
            throw new IllegalStateException("payout is " + pr.getStatus() + ", cannot approve");
        }
        pr.setStatus(PayoutStatus.APPROVED);
        pr.setApprovedBy(adminEmail);
        pr.setApprovedAt(LocalDateTime.now());
        return payoutRepo.save(pr);
    }

    @Transactional
    public PayoutRequest reject(UUID id, String adminEmail, String reason) {
        PayoutRequest pr = load(id);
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
        PayoutRequest pr = load(id);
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
        merchantService.notifyPayout(pr, "payout.completed");
        return pr;
    }

    // ── Jobs: broadcast APPROVED, confirm SUBMITTED ──────────────────────────

    @Transactional
    public void broadcast(UUID id) {
        PayoutRequest pr = load(id);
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
        PayoutRequest pr = load(id);
        if (pr.getStatus() != PayoutStatus.SUBMITTED || pr.getTxHash() == null) return;

        TronClient.TxStatus st = tron.getStatus(pr.getTxHash());
        switch (st.state()) {
            case CONFIRMED -> {
                pr.setStatus(PayoutStatus.CONFIRMED);
                pr.setConfirmations(st.confirmations());
                pr.setConfirmedAt(LocalDateTime.now());
                payoutRepo.save(pr);
                log.info("[Payout] {} CONFIRMED ({} confs)", pr.getId(), st.confirmations());
                merchantService.notifyPayout(pr, "payout.completed");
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
        merchantService.notifyPayout(pr, "payout.failed");
    }
}
