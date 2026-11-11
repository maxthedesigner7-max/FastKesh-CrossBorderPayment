package com.fastkesh.service;

import com.fastkesh.crypto.TronClient;
import com.fastkesh.entity.AccountType;
import com.fastkesh.entity.LedgerEntryType;
import com.fastkesh.entity.Merchant;
import com.fastkesh.entity.MerchantStatus;
import com.fastkesh.entity.PayoutRequest;
import com.fastkesh.entity.PayoutStatus;
import com.fastkesh.repository.MerchantRepository;
import com.fastkesh.repository.MerchantSettlementConfigRepository;
import com.fastkesh.repository.PayoutRequestRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.test.util.ReflectionTestUtils;

import java.math.BigDecimal;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Regression cover for the payout state machine.
 *
 * <ul>
 *   <li>An admin decline lands in {@link PayoutStatus#REJECTED} (not FAILED) and the
 *       USD reserve is credited back exactly once.</li>
 *   <li>Every status change reads the payout through the row-locking query, so an
 *       admin reject and the broadcast job can't both act on one payout.</li>
 *   <li>A request is made under the merchant lock: an inactive merchant is refused,
 *       the reserve is a ledger-checked debit (no overdraft), and auto-approval stops
 *       at the merchant's daily allowance.</li>
 * </ul>
 */
@ExtendWith(MockitoExtension.class)
class PayoutServiceTest {

    private static final String TRON = "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t";

    @Mock PayoutRequestRepository payoutRepo;
    @Mock MerchantSettlementConfigRepository configRepo;
    @Mock LedgerService ledgerService;
    @Mock MerchantService merchantService;
    @Mock MerchantRepository merchantRepo;
    @Mock NotificationService notificationService;
    @Mock TronClient tron;

    PayoutService service;

    private final UUID merchantId = UUID.randomUUID();
    private final UUID payoutId = UUID.randomUUID();

    @BeforeEach
    void setUp() {
        service = new PayoutService(payoutRepo, configRepo, ledgerService, merchantService,
                merchantRepo, notificationService, tron);
        ReflectionTestUtils.setField(service, "minUsd", new BigDecimal("10"));
        ReflectionTestUtils.setField(service, "autoApproveBelow", new BigDecimal("200"));
        ReflectionTestUtils.setField(service, "autoApproveDailyLimit", new BigDecimal("200"));
        ReflectionTestUtils.setField(service, "settlementMode", "auto");
    }

    private void stubSaveEchoesArgument() {
        when(payoutRepo.save(any(PayoutRequest.class))).thenAnswer(inv -> inv.getArgument(0));
    }

    private PayoutRequest pending(PayoutStatus status) {
        PayoutRequest pr = new PayoutRequest();
        pr.setId(payoutId);
        pr.setMerchantId(merchantId);
        pr.setAmountUsd(new BigDecimal("150.00"));
        pr.setAmountToken(new BigDecimal("150.00"));
        pr.setStatus(status);
        return pr;
    }

    private void lockedPayout(PayoutStatus status) {
        when(payoutRepo.findAndLockById(payoutId)).thenReturn(Optional.of(pending(status)));
    }

    private Merchant merchant(MerchantStatus status) {
        Merchant m = new Merchant();
        m.setId(merchantId);
        m.setStatus(status);
        when(merchantRepo.findAndLockById(merchantId)).thenReturn(Optional.of(m));
        return m;
    }

    // ── reject ───────────────────────────────────────────────────────────────

    @Test
    void reject_withACustomReason_landsInRejectedNotFailed() {
        stubSaveEchoesArgument();
        lockedPayout(PayoutStatus.APPROVED);

        PayoutRequest out = service.reject(payoutId, "admin@fastkesh.com", "suspicious destination address");

        assertThat(out.getStatus()).isEqualTo(PayoutStatus.REJECTED);
        assertThat(out.getFailureReason()).contains("suspicious destination address").contains("admin@fastkesh.com");
    }

    @Test
    void reject_creditsTheReserveBackExactlyOnce() {
        stubSaveEchoesArgument();
        lockedPayout(PayoutStatus.REQUESTED);

        service.reject(payoutId, "admin@fastkesh.com", "");

        ArgumentCaptor<BigDecimal> amount = ArgumentCaptor.forClass(BigDecimal.class);
        verify(ledgerService, times(1)).postManualEntry(
                eq(merchantId.toString()), eq("USD"), amount.capture(),
                eq(LedgerEntryType.CREDIT), eq(AccountType.MERCHANT), any());
        assertThat(amount.getValue()).isEqualByComparingTo("150.00");
        verify(merchantService, times(1)).notifyPayout(any(PayoutRequest.class), eq("payout.failed"));
    }

    @Test
    void reject_onATerminalPayout_isRefusedAndDoesNotTouchTheLedger() {
        lockedPayout(PayoutStatus.CONFIRMED);

        assertThatThrownBy(() -> service.reject(payoutId, "admin@fastkesh.com", "too late"))
                .isInstanceOf(IllegalStateException.class);

        verify(ledgerService, never()).postManualEntry(any(), any(), any(), any(), any(), any());
        verify(merchantService, never()).notifyPayout(any(), any());
    }

    @Test
    void reject_afterTheBroadcastWon_isRefused() {
        // The broadcast job held the row lock and moved the payout on; the reject that
        // queued behind it sees SUBMITTED and must not refund money already sent.
        lockedPayout(PayoutStatus.SUBMITTED);

        assertThatThrownBy(() -> service.reject(payoutId, "admin@fastkesh.com", "changed my mind"))
                .isInstanceOf(IllegalStateException.class);
        verify(ledgerService, never()).postManualEntry(any(), any(), any(), any(), any(), any());
    }

    @Test
    void everyStatusChangeReadsThePayoutUnderItsRowLock() {
        stubSaveEchoesArgument();
        lockedPayout(PayoutStatus.REQUESTED);
        service.approve(payoutId, "admin@fastkesh.com");

        lockedPayout(PayoutStatus.APPROVED);
        when(tron.submitUsdtTransfer(any(), any())).thenReturn("0xabc");
        service.broadcast(payoutId);

        PayoutRequest submitted = pending(PayoutStatus.SUBMITTED);
        submitted.setTxHash("0xabc");
        when(payoutRepo.findAndLockById(payoutId)).thenReturn(Optional.of(submitted));
        when(tron.getStatus("0xabc")).thenReturn(TronClient.TxStatus.pending(1));
        service.confirm(payoutId);

        verify(payoutRepo, times(3)).findAndLockById(payoutId);
        verify(payoutRepo, never()).findById(any());
    }

    @Test
    void broadcast_ofAPayoutThatIsNoLongerApproved_sendsNothing() {
        lockedPayout(PayoutStatus.REJECTED);

        service.broadcast(payoutId);

        verify(tron, never()).submitUsdtTransfer(any(), any());
    }

    // ── manual settlement: mark-paid ────────────────────────────────────────

    @Test
    void markPaid_onApproved_confirmsWithTheTxHashAndNotifiesCompleted() {
        stubSaveEchoesArgument();
        lockedPayout(PayoutStatus.APPROVED);

        PayoutRequest out = service.markPaid(payoutId, "  0xabc123  ", "admin@fastkesh.com");

        assertThat(out.getStatus()).isEqualTo(PayoutStatus.CONFIRMED);
        assertThat(out.getTxHash()).isEqualTo("0xabc123");        // trimmed
        assertThat(out.getConfirmedAt()).isNotNull();
        verify(merchantService, times(1)).notifyPayout(any(PayoutRequest.class), eq("payout.completed"));
        // the USD reserve debit stands — no credit-back on a successful payout
        verify(ledgerService, never()).postManualEntry(any(), any(), any(), any(), any(), any());
    }

    @Test
    void markPaid_worksFromSubmittedToo() {
        stubSaveEchoesArgument();
        lockedPayout(PayoutStatus.SUBMITTED);

        PayoutRequest out = service.markPaid(payoutId, "deadbeef", "admin@fastkesh.com");

        assertThat(out.getStatus()).isEqualTo(PayoutStatus.CONFIRMED);
        verify(merchantService, times(1)).notifyPayout(any(PayoutRequest.class), eq("payout.completed"));
    }

    @Test
    void markPaid_withoutATxHash_isRejected() {
        lockedPayout(PayoutStatus.APPROVED);

        assertThatThrownBy(() -> service.markPaid(payoutId, "   ", "admin@fastkesh.com"))
                .isInstanceOf(IllegalArgumentException.class);

        verify(merchantService, never()).notifyPayout(any(), any());
    }

    @Test
    void markPaid_onARequestedPayout_isRefused() {
        lockedPayout(PayoutStatus.REQUESTED);

        assertThatThrownBy(() -> service.markPaid(payoutId, "0xabc", "admin@fastkesh.com"))
                .isInstanceOf(IllegalStateException.class);

        verify(merchantService, never()).notifyPayout(any(), any());
    }

    // ── request ──────────────────────────────────────────────────────────────

    @Test
    void request_reservesWithALedgerCheckedDebitUnderTheMerchantLock() {
        stubSaveEchoesArgument();
        merchant(MerchantStatus.ACTIVE);
        when(payoutRepo.sumAutoApprovedSince(eq(merchantId), any())).thenReturn(BigDecimal.ZERO);

        PayoutRequest pr = service.request(merchantId, new BigDecimal("50"), TRON, null);

        verify(merchantRepo).findAndLockById(merchantId);
        verify(ledgerService).debitIfFunded(AccountType.MERCHANT, merchantId.toString(), "USD",
                new BigDecimal("50"), BigDecimal.ZERO, "Settlement reserve", null);
        // never the cached balance, never an unchecked debit
        verify(ledgerService, never()).getCurrentBalance(any(), any());
        verify(ledgerService, never()).postManualEntry(any(), any(), any(), any(), any(), any());
        assertThat(pr.getStatus()).isEqualTo(PayoutStatus.APPROVED);
        assertThat(pr.getApprovedBy()).isEqualTo("auto");
    }

    @Test
    void request_byAMerchantThatIsNotActive_isRefusedBeforeAnyMoneyMoves() {
        merchant(MerchantStatus.SUSPENDED);

        assertThatThrownBy(() -> service.request(merchantId, new BigDecimal("50"), TRON, null))
                .isInstanceOf(AccessDeniedException.class);

        merchant(MerchantStatus.PENDING);
        assertThatThrownBy(() -> service.request(merchantId, new BigDecimal("50"), TRON, null))
                .isInstanceOf(AccessDeniedException.class);

        verify(ledgerService, never()).debitIfFunded(any(), any(), any(), any(), any(), any(), any());
        verify(payoutRepo, never()).save(any());
    }

    @Test
    void request_pastTheDailyAutoApprovalAllowance_waitsForReview() {
        stubSaveEchoesArgument();
        merchant(MerchantStatus.ACTIVE);
        // Each request is under the $200 threshold, but $180 was already auto-approved today.
        when(payoutRepo.sumAutoApprovedSince(eq(merchantId), any())).thenReturn(new BigDecimal("180"));

        PayoutRequest pr = service.request(merchantId, new BigDecimal("50"), TRON, null);

        assertThat(pr.getStatus()).isEqualTo(PayoutStatus.REQUESTED);
        assertThat(pr.getApprovedBy()).isNull();
        verify(notificationService).notifyAdmins(eq("Settlement request"), any(), any());
    }

    @Test
    void request_atOrAboveTheThreshold_waitsForReviewWhateverTheAllowance() {
        stubSaveEchoesArgument();
        merchant(MerchantStatus.ACTIVE);

        PayoutRequest pr = service.request(merchantId, new BigDecimal("200"), TRON, null);

        assertThat(pr.getStatus()).isEqualTo(PayoutStatus.REQUESTED);
        verify(payoutRepo, never()).sumAutoApprovedSince(any(), any());
    }

    @Test
    void request_repeatedWithItsIdempotencyKey_returnsTheOriginalWithoutAnotherReserve() {
        PayoutRequest original = pending(PayoutStatus.APPROVED);
        when(payoutRepo.findByMerchantIdAndIdempotencyKey(merchantId, "wd-1")).thenReturn(Optional.of(original));

        assertThat(service.request(merchantId, new BigDecimal("50"), TRON, "wd-1")).isSameAs(original);

        verify(ledgerService, never()).debitIfFunded(any(), any(), any(), any(), any(), any(), any());
    }
}
