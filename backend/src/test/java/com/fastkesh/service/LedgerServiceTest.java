package com.fastkesh.service;

import com.fastkesh.entity.AccountType;
import com.fastkesh.entity.AgentProfile;
import com.fastkesh.entity.LedgerEntry;
import com.fastkesh.entity.LedgerEntryType;
import com.fastkesh.entity.Merchant;
import com.fastkesh.entity.Transaction;
import com.fastkesh.exception.InsufficientFundsException;
import com.fastkesh.repository.AgentCommissionRepository;
import com.fastkesh.repository.AgentProfileRepository;
import com.fastkesh.repository.LedgerEntryRepository;
import com.fastkesh.repository.MerchantCorridorRateRepository;
import com.fastkesh.repository.MerchantRepository;
import com.fastkesh.repository.TransactionRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * The ledger's running balance must never be computed from the cache, and the
 * cache must never see a balance that did not commit. Otherwise a rolled-back
 * swap leaves a phantom balance in Redis and every later entry chains from it.
 *
 * <p>Also pins the spending rules: a debit that the ledger can't cover is refused
 * before anything is posted, amounts are never negative, the PLATFORM account is
 * locked like any other, and a swap can't spend agent float promised elsewhere.
 */
class LedgerServiceTest {

    private final LedgerEntryRepository ledgerRepo = mock(LedgerEntryRepository.class);
    private final BalanceCacheService cache = mock(BalanceCacheService.class);
    private final AgentProfileRepository agentRepo = mock(AgentProfileRepository.class);
    private final MerchantRepository merchantRepo = mock(MerchantRepository.class);
    private final TransactionRepository txnRepo = mock(TransactionRepository.class);
    private final LedgerLocks locks = mock(LedgerLocks.class);
    private final LedgerService ledger = new LedgerService(ledgerRepo, cache, agentRepo, merchantRepo,
            mock(AgentCommissionRepository.class), mock(MerchantCorridorRateRepository.class), txnRepo, locks);

    private final String agentId = UUID.randomUUID().toString();

    @BeforeEach
    void setUp() {
        when(agentRepo.findAndLockById(any())).thenReturn(Optional.of(new AgentProfile()));
        when(ledgerRepo.save(any(LedgerEntry.class))).thenAnswer(inv -> inv.getArgument(0));
        stubBalance(agentId, "USD", "100");
    }

    @AfterEach
    void tearDown() {
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.clearSynchronization();
        }
    }

    private void stubBalance(String account, String ccy, String balance) {
        LedgerEntry latest = new LedgerEntry();
        latest.setBalanceAfter(new BigDecimal(balance));
        when(ledgerRepo.findTopByAccountIdAndCurrencyOrderByCreatedAtDescSeqDesc(account, ccy))
                .thenReturn(Optional.of(latest));
    }

    @Test
    void aNewEntryChainsFromTheLedgerNotFromAStaleCachedBalance() {
        when(cache.getBalance(agentId, "USD")).thenReturn(new BigDecimal("999")); // phantom

        LedgerEntry e = ledger.postManualEntry(agentId, "USD", new BigDecimal("50"),
                LedgerEntryType.CREDIT, AccountType.AGENT, "top-up");

        assertThat(e.getBalanceAfter()).isEqualByComparingTo("150");
    }

    @Test
    void theCacheIsOnlyUpdatedOnceTheEntryCommits() {
        TransactionSynchronizationManager.initSynchronization();

        ledger.postManualEntry(agentId, "USD", new BigDecimal("50"),
                LedgerEntryType.CREDIT, AccountType.AGENT, "top-up");

        verify(cache, never()).updateBalance(anyString(), anyString(), any());

        List<TransactionSynchronization> syncs = TransactionSynchronizationManager.getSynchronizations();
        syncs.forEach(TransactionSynchronization::afterCommit);
        syncs.forEach(s -> s.afterCompletion(TransactionSynchronization.STATUS_COMMITTED));

        verify(cache).updateBalance(eq(agentId), eq("USD"), eq(new BigDecimal("150")));
        verify(cache, never()).evict(anyString(), anyString());
    }

    @Test
    void aRolledBackEntryEvictsInsteadOfPublishingItsBalance() {
        TransactionSynchronizationManager.initSynchronization();

        ledger.postManualEntry(agentId, "USD", new BigDecimal("50"),
                LedgerEntryType.DEBIT, AccountType.AGENT, "reserve");

        TransactionSynchronizationManager.getSynchronizations()
                .forEach(s -> s.afterCompletion(TransactionSynchronization.STATUS_ROLLED_BACK));

        verify(cache, never()).updateBalance(anyString(), anyString(), any());
        verify(cache).evict(agentId, "USD");
    }

    // ── spending rules ───────────────────────────────────────────────────────

    @Test
    void aDebitTheLedgerCannotCoverIsRefusedAndNothingIsPosted() {
        when(cache.getBalance(agentId, "USD")).thenReturn(new BigDecimal("999")); // the cache must not matter

        assertThatThrownBy(() -> ledger.debitIfFunded(AccountType.AGENT, agentId, "USD", new BigDecimal("100.01"),
                BigDecimal.ZERO, "too much", null))
                .isInstanceOf(InsufficientFundsException.class)
                .hasMessageContaining("available 100.00 USD");

        verify(agentRepo).findAndLockById(UUID.fromString(agentId)); // checked under the account lock
        verify(ledgerRepo, never()).save(any());
    }

    @Test
    void aDebitMayNotSpendWhatIsAlreadyCommitted() {
        assertThatThrownBy(() -> ledger.debitIfFunded(AccountType.AGENT, agentId, "USD", new BigDecimal("50"),
                new BigDecimal("60"), "withdrawal", null))
                .isInstanceOf(InsufficientFundsException.class);

        LedgerEntry ok = ledger.debitIfFunded(AccountType.AGENT, agentId, "USD", new BigDecimal("40"),
                new BigDecimal("60"), "withdrawal", null);
        assertThat(ok.getEntryType()).isEqualTo(LedgerEntryType.DEBIT);
        assertThat(ok.getBalanceAfter()).isEqualByComparingTo("60");
    }

    @Test
    void negativeAmountsAreRefused() {
        assertThatThrownBy(() -> ledger.postManualEntry(agentId, "USD", new BigDecimal("-5"),
                LedgerEntryType.DEBIT, AccountType.AGENT, "a debit that would credit"))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> ledger.debitIfFunded(AccountType.AGENT, agentId, "USD", new BigDecimal("-5"),
                BigDecimal.ZERO, "negative", null))
                .isInstanceOf(IllegalArgumentException.class);
        verify(ledgerRepo, never()).save(any());
    }

    @Test
    void platformPostingsTakeALockToo() {
        stubBalance("PLATFORM", "USD", "10");

        LedgerEntry e = ledger.postManualEntry("PLATFORM", "USD", new BigDecimal("2"),
                LedgerEntryType.CREDIT, AccountType.PLATFORM, "fee");

        verify(locks).lockAccount(AccountType.PLATFORM, "PLATFORM");
        assertThat(e.getBalanceAfter()).isEqualByComparingTo("12");
    }

    @Test
    void aSwapCannotSpendFloatPromisedToTheAgentsOtherPayments() {
        UUID merchant = UUID.randomUUID();
        when(merchantRepo.findAndLockById(merchant)).thenReturn(Optional.of(new Merchant()));
        Transaction txn = new Transaction();
        txn.setId(UUID.randomUUID());
        txn.setMerchantId(merchant);
        txn.setAssignedAgentId(UUID.fromString(agentId));
        txn.setTargetCurrency("BDT");
        txn.setUsdAmount(new BigDecimal("50"));
        txn.setLocalAmount(new BigDecimal("5600"));
        // Agent holds 100 USD; 80 of it is promised to its other open payments.
        when(txnRepo.floatHeldByAgentExcluding(txn.getAssignedAgentId(), txn.getId())).thenReturn(new BigDecimal("80"));

        assertThatThrownBy(() -> ledger.postAtomicSwap(txn))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("Agent float cannot cover this payment");
        verify(ledgerRepo, never()).save(any());
    }
}
