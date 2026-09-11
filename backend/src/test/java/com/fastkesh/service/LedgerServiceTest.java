package com.fastkesh.service;

import com.fastkesh.entity.AccountType;
import com.fastkesh.entity.AgentProfile;
import com.fastkesh.entity.LedgerEntry;
import com.fastkesh.entity.LedgerEntryType;
import com.fastkesh.repository.AgentCommissionRepository;
import com.fastkesh.repository.AgentProfileRepository;
import com.fastkesh.repository.LedgerEntryRepository;
import com.fastkesh.repository.MerchantCorridorRateRepository;
import com.fastkesh.repository.MerchantRepository;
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
 */
class LedgerServiceTest {

    private final LedgerEntryRepository ledgerRepo = mock(LedgerEntryRepository.class);
    private final BalanceCacheService cache = mock(BalanceCacheService.class);
    private final AgentProfileRepository agentRepo = mock(AgentProfileRepository.class);
    private final LedgerService ledger = new LedgerService(ledgerRepo, cache, agentRepo,
            mock(MerchantRepository.class), mock(AgentCommissionRepository.class),
            mock(MerchantCorridorRateRepository.class));

    private final String agentId = UUID.randomUUID().toString();

    @BeforeEach
    void setUp() {
        when(agentRepo.findAndLockById(any())).thenReturn(Optional.of(new AgentProfile()));
        when(ledgerRepo.save(any(LedgerEntry.class))).thenAnswer(inv -> inv.getArgument(0));
        LedgerEntry latest = new LedgerEntry();
        latest.setBalanceAfter(new BigDecimal("100"));
        when(ledgerRepo.findTopByAccountIdAndCurrencyOrderByCreatedAtDescSeqDesc(agentId, "USD"))
                .thenReturn(Optional.of(latest));
    }

    @AfterEach
    void tearDown() {
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.clearSynchronization();
        }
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
}
