package com.fastkesh.service;

import com.fastkesh.entity.*;
import com.fastkesh.repository.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * LedgerService — The financial brain of the Atomic Swap Engine.
 */
@Service
public class LedgerService {

    private static final Logger log = LoggerFactory.getLogger(LedgerService.class);

    private final LedgerEntryRepository ledgerRepo;
    private final BalanceCacheService balanceCache;
    private final AgentProfileRepository agentRepo;
    private final MerchantRepository merchantRepo;
    private final AgentCommissionRepository commissionRepo;
    private final com.fastkesh.repository.MerchantCorridorRateRepository corridorRateRepo;

    public LedgerService(LedgerEntryRepository ledgerRepo, 
                         BalanceCacheService balanceCache,
                         AgentProfileRepository agentRepo,
                         MerchantRepository merchantRepo,
                         AgentCommissionRepository commissionRepo,
                         com.fastkesh.repository.MerchantCorridorRateRepository corridorRateRepo) {
        this.ledgerRepo = ledgerRepo;
        this.balanceCache = balanceCache;
        this.agentRepo = agentRepo;
        this.merchantRepo = merchantRepo;
        this.commissionRepo = commissionRepo;
        this.corridorRateRepo = corridorRateRepo;
    }

    @Transactional
    public void postAtomicSwap(Transaction txn) {
        log.info("⚡ [Ledger] BEGIN ATOMIC SWAP — txn={} agent={} merchant={}",
                txn.getId(), txn.getAssignedAgentId(), txn.getMerchantId());

        validate(txn);

        Merchant merchant = merchantRepo.findAndLockById(txn.getMerchantId())
                .orElseThrow(() -> new IllegalStateException("Merchant not found: " + txn.getMerchantId()));
        AgentProfile agent = agentRepo.findAndLockById(txn.getAssignedAgentId())
                .orElseThrow(() -> new IllegalStateException("Agent not found: " + txn.getAssignedAgentId()));

        String agentId    = txn.getAssignedAgentId().toString();
        String merchantId = txn.getMerchantId().toString();
        String localCcy   = txn.getTargetCurrency();
        BigDecimal local  = txn.getLocalAmount();
        BigDecimal usd    = txn.getUsdAmount();
        BigDecimal spread = txn.getSpread() != null ? txn.getSpread() : BigDecimal.ZERO;
        UUID txnId        = txn.getId();

        // ── Entry 1: CREDIT Agent local currency ──────────────────────────────
        BigDecimal agentLocalBefore = getCurrentBalance(agentId, localCcy);
        BigDecimal agentLocalAfter  = agentLocalBefore.add(local);
        post(txnId, AccountType.AGENT, agentId, localCcy, LedgerEntryType.CREDIT, local, agentLocalAfter, "Customer payment received");

        // ── Entry 2: DEBIT Agent USD float ────────────────────────────────────
        BigDecimal agentUsdBefore = getCurrentBalance(agentId, "USD");
        BigDecimal agentUsdAfter  = agentUsdBefore.subtract(usd);
        post(txnId, AccountType.AGENT, agentId, "USD", LedgerEntryType.DEBIT, usd, agentUsdAfter, "Principal settlement");

        // ── Entry 3: CREDIT Merchant USD ──────────────────────────────────────
        BigDecimal merchantPayout = usd.subtract(spread);
        BigDecimal merchantUsdBefore = getCurrentBalance(merchantId, "USD");
        BigDecimal merchantUsdAfter  = merchantUsdBefore.add(merchantPayout);
        post(txnId, AccountType.MERCHANT, merchantId, "USD", LedgerEntryType.CREDIT, merchantPayout, merchantUsdAfter, "Merchant payout");

        if (spread.compareTo(BigDecimal.ZERO) > 0) {
            // 💰 [Dynamic Model] Calculate cuts based on profile settings
            // Check for Corridor-Specific Override first
            BigDecimal merchantRateVal = merchant.getCommissionRate();
            var corridorOpt = corridorRateRepo.findByMerchantIdAndTargetCurrency(merchant.getId(), localCcy);
            if (corridorOpt.isPresent()) {
                merchantRateVal = corridorOpt.get().getCommissionRate();
                log.info("🎯 [Ledger] Using Corridor-Specific Rate for merchant {}: {}% for {}", 
                        merchant.getBusinessName(), merchantRateVal, localCcy);
            }

            BigDecimal merchantRate = merchantRateVal.divide(new BigDecimal("100"), 4, RoundingMode.HALF_UP);
            BigDecimal agentRate    = agent.getCommissionRate().divide(new BigDecimal("100"), 4, RoundingMode.HALF_UP);

            BigDecimal merchantCut = spread.multiply(merchantRate).setScale(4, RoundingMode.HALF_UP);
            BigDecimal agentCut    = spread.multiply(agentRate).setScale(4, RoundingMode.HALF_UP);
            BigDecimal platformCut = spread.subtract(merchantCut).subtract(agentCut); 

            // ── Entry 4: CREDIT Agent USD commission (3%) ───────────
            // Use the running balance (agentUsdAfter) from Entry 2
            BigDecimal agentUsdAfterComm = agentUsdAfter.add(agentCut);
            post(txnId, AccountType.AGENT, agentId, "USD", LedgerEntryType.CREDIT, agentCut, agentUsdAfterComm, "Agent commission");
            agentUsdAfter = agentUsdAfterComm; // Update running balance

            // ── Entry 5: CREDIT Merchant USD commission (90%) ────────
            // Use the running balance (merchantUsdAfter) from Entry 3
            BigDecimal merchantUsdAfterComm = merchantUsdAfter.add(merchantCut);
            post(txnId, AccountType.MERCHANT, merchantId, "USD", LedgerEntryType.CREDIT, merchantCut, merchantUsdAfterComm, "Merchant commission");
            merchantUsdAfter = merchantUsdAfterComm; // Update running balance

            // ── Entry 6: CREDIT Platform USD (7%) ───────────────────
            BigDecimal platformBefore = getCurrentBalance("PLATFORM", "USD");
            BigDecimal platformAfter  = platformBefore.add(platformCut);
            post(txnId, AccountType.PLATFORM, "PLATFORM", "USD", LedgerEntryType.CREDIT, platformCut, platformAfter, "Platform fee revenue");

            AgentCommission commission = new AgentCommission();
            commission.setAgentId(txn.getAssignedAgentId());
            commission.setTransactionId(txnId);
            commission.setAmount(agentCut);
            commission.setCurrency("USD");
            commission.setStatus(AgentCommission.CommissionStatus.EARNED);
            commissionRepo.save(commission);
        }

        log.info("✅ [Ledger] ATOMIC SWAP COMPLETE — txn={}", txn.getId());
    }

    @Transactional
    public LedgerEntry postManualEntry(String accountId, String currency, BigDecimal amount,
                                       LedgerEntryType type, AccountType accountType, String description) {
        lockAccount(accountType, accountId);
        BigDecimal current = getCurrentBalance(accountId, currency);
        BigDecimal newBalance = type == LedgerEntryType.CREDIT ? current.add(amount) : current.subtract(amount);
        return post(null, accountType, accountId, currency, type, amount, newBalance, description);
    }
  
    private void lockAccount(AccountType type, String id) {
        if (id.equals("PLATFORM")) return;
        try {
            UUID uuid = UUID.fromString(id);
            if (type == AccountType.AGENT) agentRepo.findAndLockById(uuid).orElseThrow();
            else if (type == AccountType.MERCHANT) merchantRepo.findAndLockById(uuid).orElseThrow();
        } catch (Exception e) {
            log.warn("Failed to lock account {} of type {}: {}", id, type, e.getMessage());
        }
    }

    public BigDecimal getCurrentBalance(String accountId, String currency) {
        BigDecimal cached = balanceCache.getBalance(accountId, currency);
        if (cached != null) return cached;
        Optional<LedgerEntry> latest = ledgerRepo.findTopByAccountIdAndCurrencyOrderByCreatedAtDesc(accountId, currency);
        BigDecimal balance = latest.map(LedgerEntry::getBalanceAfter).orElse(BigDecimal.ZERO);
        balanceCache.updateBalance(accountId, currency, balance);
        return balance;
    }

    public List<LedgerEntry> getEntriesForAccount(String accountId, String currency) {
        return ledgerRepo.findByAccountIdAndCurrencyOrderByCreatedAtDesc(accountId, currency);
    }

    private LedgerEntry post(UUID txnId, AccountType accountType, String accountId,
                              String currency, LedgerEntryType type, BigDecimal amount,
                              BigDecimal balanceAfter, String description) {
        LedgerEntry entry = new LedgerEntry();
        entry.setTransactionId(txnId);
        entry.setAccountType(accountType);
        entry.setAccountId(accountId);
        entry.setCurrency(currency);
        entry.setEntryType(type);
        entry.setAmount(amount);
        entry.setBalanceAfter(balanceAfter);
        entry.setDescription(description);

        LedgerEntry saved = ledgerRepo.save(entry);
        balanceCache.updateBalance(accountId, currency, balanceAfter);

        log.debug("   📒 {} {} {} {} → balance={}", type, amount, currency, accountId, balanceAfter);
        return saved;
    }
  
    private void validate(Transaction txn) {
        if (txn.getAssignedAgentId() == null)
            throw new IllegalStateException("Cannot post swap: no agent assigned for txn " + txn.getId());
        if (txn.getMerchantId() == null)
            throw new IllegalStateException("Cannot post swap: no merchant for txn " + txn.getId());
        if (txn.getUsdAmount() == null || txn.getUsdAmount().compareTo(BigDecimal.ZERO) <= 0)
            throw new IllegalStateException("Cannot post swap: invalid USD amount for txn " + txn.getId());
        if (txn.getLocalAmount() == null || txn.getLocalAmount().compareTo(BigDecimal.ZERO) <= 0)
            throw new IllegalStateException("Cannot post swap: invalid local amount for txn " + txn.getId());
    }
}

