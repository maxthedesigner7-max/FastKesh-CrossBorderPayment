package com.fastkesh.service;

import com.fastkesh.crypto.TronClient;
import com.fastkesh.entity.AccountType;
import com.fastkesh.entity.LedgerEntryType;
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
 * Regression cover for the payout reversal path. An admin decline must land the
 * request in {@link PayoutStatus#REJECTED} (not FAILED) regardless of the wording
 * of the reason, and the USD reserve must be credited back exactly once.
 */
@ExtendWith(MockitoExtension.class)
class PayoutServiceTest {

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

    @Test
    void reject_withACustomReason_landsInRejectedNotFailed() {
        stubSaveEchoesArgument();
        when(payoutRepo.findById(payoutId)).thenReturn(Optional.of(pending(PayoutStatus.APPROVED)));

        PayoutRequest out = service.reject(payoutId, "admin@fastkesh.com", "suspicious destination address");

        assertThat(out.getStatus()).isEqualTo(PayoutStatus.REJECTED);
        assertThat(out.getFailureReason()).contains("suspicious destination address").contains("admin@fastkesh.com");
    }

    @Test
    void reject_creditsTheReserveBackExactlyOnce() {
        stubSaveEchoesArgument();
        when(payoutRepo.findById(payoutId)).thenReturn(Optional.of(pending(PayoutStatus.REQUESTED)));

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
        when(payoutRepo.findById(payoutId)).thenReturn(Optional.of(pending(PayoutStatus.CONFIRMED)));

        assertThatThrownBy(() -> service.reject(payoutId, "admin@fastkesh.com", "too late"))
                .isInstanceOf(IllegalStateException.class);

        verify(ledgerService, never()).postManualEntry(any(), any(), any(), any(), any(), any());
        verify(merchantService, never()).notifyPayout(any(), any());
    }

    // ── manual settlement: mark-paid ────────────────────────────────────────

    @Test
    void markPaid_onApproved_confirmsWithTheTxHashAndNotifiesCompleted() {
        stubSaveEchoesArgument();
        when(payoutRepo.findById(payoutId)).thenReturn(Optional.of(pending(PayoutStatus.APPROVED)));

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
        when(payoutRepo.findById(payoutId)).thenReturn(Optional.of(pending(PayoutStatus.SUBMITTED)));

        PayoutRequest out = service.markPaid(payoutId, "deadbeef", "admin@fastkesh.com");

        assertThat(out.getStatus()).isEqualTo(PayoutStatus.CONFIRMED);
        verify(merchantService, times(1)).notifyPayout(any(PayoutRequest.class), eq("payout.completed"));
    }

    @Test
    void markPaid_withoutATxHash_isRejected() {
        when(payoutRepo.findById(payoutId)).thenReturn(Optional.of(pending(PayoutStatus.APPROVED)));

        assertThatThrownBy(() -> service.markPaid(payoutId, "   ", "admin@fastkesh.com"))
                .isInstanceOf(IllegalArgumentException.class);

        verify(merchantService, never()).notifyPayout(any(), any());
    }

    @Test
    void markPaid_onARequestedPayout_isRefused() {
        when(payoutRepo.findById(payoutId)).thenReturn(Optional.of(pending(PayoutStatus.REQUESTED)));

        assertThatThrownBy(() -> service.markPaid(payoutId, "0xabc", "admin@fastkesh.com"))
                .isInstanceOf(IllegalStateException.class);

        verify(merchantService, never()).notifyPayout(any(), any());
    }
}
