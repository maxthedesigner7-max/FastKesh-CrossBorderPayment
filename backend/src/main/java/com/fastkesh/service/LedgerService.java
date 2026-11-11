package com.fastkesh.service;

import com.fastkesh.entity.*;
import com.fastkesh.exception.InsufficientFundsException;
import com.fastkesh.repository.AgentCommissionRepository;
import com.fastkesh.repository.AgentProfileRepository;
import com.fastkesh.repository.LedgerEntryRepository;
import com.fastkesh.repository.MerchantCorridorRateRepository;
import com.fastkesh.repository.MerchantRepository;
import com.fastkesh.repository.TransactionRepository;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * LedgerService — the financial core of the Atomic Swap Engine. Every balance is
 * derived from immutable {@link LedgerEntry} rows; there are no balance columns.
 *
 * <p>Balances have two readers. {@link #getCurrentBalance} is the fast path for
 * display and liquidity checks and may be served from Redis. Every <em>write</em>
 * computes its running {@code balance_after} from the ledger itself, under the
 * account lock, and the cache is only refreshed once the write has committed —
 * so a rolled-back swap can never leave a phantom balance that later entries
 * would chain from.
 *
 * <p>Every posting first takes its account's lock — the merchant or agent profile
 * row, or an advisory lock for the PLATFORM account, which has no row — so
 * postings to one account queue up and each chains from the one before it.
 * {@link #debitIfFunded} is the only way to spend money that might not be there:
 * it checks the ledger balance under that lock and refuses an overdraft.
 */
@Service
@RequiredArgsConstructor
public class LedgerService {

    private static final Logger log = LoggerFactory.getLogger(LedgerService.class);

    private final LedgerEntryRepository ledgerRepo;
    private final BalanceCacheService balanceCache;
    private final AgentProfileRepository agentRepo;
    private final MerchantRepository merchantRepo;
    private final AgentCommissionRepository commissionRepo;
    private final MerchantCorridorRateRepository corridorRateRepo;
    private final TransactionRepository txnRepo;
    private final LedgerLocks locks;

    @Transactional
    public void postAtomicSwap(Transaction txn) {
        log.info("[Ledger] BEGIN ATOMIC SWAP txn={} agent={} merchant={}",
                txn.getId(), txn.getAssignedAgentId(), txn.getMerchantId());

        validate(txn);

        Merchant merchant = merchantRepo.findAndLockById(txn.getMerchantId())
                .orElseThrow(() -> new IllegalStateException("Merchant not found: " + txn.getMerchantId()));
        AgentProfile agent = agentRepo.findAndLockById(txn.getAssignedAgentId())
                .orElseThrow(() -> new IllegalStateException("Agent not found: " + txn.getAssignedAgentId()));

        // Last line of defence against a double credit: the swap is posted at most
        // once per transaction, whatever path (or race) got us here. Checked after
        // taking the account locks so a concurrent poster has already committed.
        if (ledgerRepo.countByTransactionId(txn.getId()) > 0) {
            throw new IllegalStateException("Atomic swap already posted for txn " + txn.getId());
        }

        String agentId    = txn.getAssignedAgentId().toString();
        String merchantId = txn.getMerchantId().toString();
        String localCcy   = txn.getTargetCurrency();
        BigDecimal local  = txn.getLocalAmount();
        BigDecimal usd    = txn.getUsdAmount();
        BigDecimal spread = txn.getSpread() != null ? txn.getSpread() : BigDecimal.ZERO;
        UUID txnId        = txn.getId();

        // The agent's USD float pays the merchant, so it must cover this payment
        // without dipping into float promised to the agent's other open payments.
        // Checked here, under the agent lock, so no path — an admin completing an
        // expired payment, a float withdrawal racing a completion — can drive the
        // float negative and leave the platform owed money it never held.
        BigDecimal agentUsdBefore = ledgerBalance(agentId, "USD");
        BigDecimal promisedElsewhere = txnRepo.floatHeldByAgentExcluding(txn.getAssignedAgentId(), txnId);
        if (agentUsdBefore.subtract(promisedElsewhere).compareTo(usd) < 0) {
            throw new IllegalStateException("Agent float cannot cover this payment: it needs " + money(usd)
                    + " USD, the agent holds " + money(agentUsdBefore) + " USD and " + money(promisedElsewhere)
                    + " USD of that is promised to its other open payments. Top up the agent's float first.");
        }

        // ── Entry 1: CREDIT Agent local currency ──────────────────────────────
        BigDecimal agentLocalBefore = ledgerBalance(agentId, localCcy);
        BigDecimal agentLocalAfter  = agentLocalBefore.add(local);
        post(txnId, AccountType.AGENT, agentId, localCcy, LedgerEntryType.CREDIT, local, agentLocalAfter, "Customer payment received");

        // ── Entry 2: DEBIT Agent USD float ────────────────────────────────────
        BigDecimal agentUsdAfter  = agentUsdBefore.subtract(usd);
        post(txnId, AccountType.AGENT, agentId, "USD", LedgerEntryType.DEBIT, usd, agentUsdAfter, "Principal settlement");

        // ── Entry 3: CREDIT Merchant USD ──────────────────────────────────────
        BigDecimal merchantPayout = usd.subtract(spread);
        BigDecimal merchantUsdBefore = ledgerBalance(merchantId, "USD");
        BigDecimal merchantUsdAfter  = merchantUsdBefore.add(merchantPayout);
        post(txnId, AccountType.MERCHANT, merchantId, "USD", LedgerEntryType.CREDIT, merchantPayout, merchantUsdAfter, "Merchant payout");

        if (spread.compareTo(BigDecimal.ZERO) > 0) {
            // Commission cuts are driven by each party's configured rate, with an
            // optional per-corridor override for the merchant.
            BigDecimal merchantRateVal = merchant.getCommissionRate();
            var corridorOpt = corridorRateRepo.findByMerchantIdAndTargetCurrency(merchant.getId(), localCcy);
            if (corridorOpt.isPresent()) {
                merchantRateVal = corridorOpt.get().getCommissionRate();
                log.info("[Ledger] Using corridor-specific rate for merchant {}: {}% ({})",
                        merchant.getBusinessName(), merchantRateVal, localCcy);
            }

            BigDecimal merchantRate = merchantRateVal.divide(new BigDecimal("100"), 4, RoundingMode.HALF_UP);
            BigDecimal agentRate    = agent.getCommissionRate().divide(new BigDecimal("100"), 4, RoundingMode.HALF_UP);

            BigDecimal merchantCut = spread.multiply(merchantRate).setScale(4, RoundingMode.HALF_UP);
            BigDecimal agentCut    = spread.multiply(agentRate).setScale(4, RoundingMode.HALF_UP);
            BigDecimal platformCut = spread.subtract(merchantCut).subtract(agentCut);

            // ── Entry 4: CREDIT Agent USD commission ──────────────────────────
            BigDecimal agentUsdAfterComm = agentUsdAfter.add(agentCut);
            post(txnId, AccountType.AGENT, agentId, "USD", LedgerEntryType.CREDIT, agentCut, agentUsdAfterComm, "Agent commission");

            // ── Entry 5: CREDIT Merchant USD commission ───────────────────────
            BigDecimal merchantUsdAfterComm = merchantUsdAfter.add(merchantCut);
            post(txnId, AccountType.MERCHANT, merchantId, "USD", LedgerEntryType.CREDIT, merchantCut, merchantUsdAfterComm, "Merchant commission");

            // ── Entry 6: CREDIT Platform USD ──────────────────────────────────
            // Every swap credits this one account; without the lock, concurrent
            // swaps would each chain from the same balance and lose each other's fee.
            lockAccount(AccountType.PLATFORM, "PLATFORM");
            BigDecimal platformBefore = ledgerBalance("PLATFORM", "USD");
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

        log.info("[Ledger] ATOMIC SWAP COMPLETE txn={}", txn.getId());
    }

    @Transactional
    public LedgerEntry postManualEntry(String accountId, String currency, BigDecimal amount,
                                       LedgerEntryType type, AccountType accountType, String description) {
        return postManualEntry(accountId, currency, amount, type, accountType, description, null);
    }

    /**
     * As above, tagging the entry with a {@code reference} that names the money
     * movement it belongs to (e.g. {@code merchant-withdrawal:<id>}), so the whole
     * movement can later be found — and reversed exactly — by {@link #reverseByReference}.
     */
    @Transactional
    public LedgerEntry postManualEntry(String accountId, String currency, BigDecimal amount,
                                       LedgerEntryType type, AccountType accountType, String description,
                                       String reference) {
        requireNonNegative(amount);
        lockAccount(accountType, accountId);
        BigDecimal current = ledgerBalance(accountId, currency);
        BigDecimal newBalance = type == LedgerEntryType.CREDIT ? current.add(amount) : current.subtract(amount);
        return post(null, accountType, accountId, currency, type, amount, newBalance, description, reference);
    }

    /**
     * Debit an account only if the ledger covers it. The balance is read from the
     * ledger — never the cache — under the account lock, so concurrent debits queue
     * up and each one sees the debits before it: two requests cannot both spend the
     * same money.
     *
     * <p>Refusing posts nothing, so a refusal does not doom the caller's transaction
     * ({@code noRollbackFor}); a caller that wants to answer it gracefully may catch it.
     *
     * @param committed part of the balance that is spoken for and may not be spent
     *                  here (an agent's float promised to its open payments); zero if none
     * @throws InsufficientFundsException when {@code balance − committed < amount}
     */
    @Transactional(noRollbackFor = InsufficientFundsException.class)
    public LedgerEntry debitIfFunded(AccountType accountType, String accountId, String currency, BigDecimal amount,
                                     BigDecimal committed, String description, String reference) {
        if (amount == null || amount.signum() <= 0) {
            throw new IllegalArgumentException("Debit amount must be positive (got " + amount + ")");
        }
        lockAccount(accountType, accountId);
        BigDecimal current = ledgerBalance(accountId, currency);
        BigDecimal spendable = current.subtract(committed != null ? committed : BigDecimal.ZERO);
        if (spendable.compareTo(amount) < 0) {
            throw new InsufficientFundsException(currency, spendable.max(BigDecimal.ZERO), amount);
        }
        return post(null, accountType, accountId, currency, LedgerEntryType.DEBIT, amount,
                current.subtract(amount), description, reference);
    }

    /**
     * Post the exact opposite of every entry tagged {@code reference}, each tagged
     * {@code reference + ":reversal"}. Refuses if the movement was never posted
     * (nothing to undo) or has already been reversed.
     *
     * @return the number of entries reversed
     */
    @Transactional
    public int reverseByReference(String reference, String why) {
        String reversalRef = reference + ":reversal";
        if (ledgerRepo.existsByReference(reversalRef)) {
            throw new IllegalStateException("Ledger movement " + reference + " was already reversed");
        }
        List<LedgerEntry> original = ledgerRepo.findByReferenceOrderByCreatedAtAscSeqAsc(reference);
        if (original.isEmpty()) {
            throw new IllegalStateException("No ledger entries found for " + reference + " — nothing to reverse");
        }
        for (LedgerEntry e : original) {
            LedgerEntryType opposite = e.getEntryType() == LedgerEntryType.CREDIT
                    ? LedgerEntryType.DEBIT : LedgerEntryType.CREDIT;
            postManualEntry(e.getAccountId(), e.getCurrency(), e.getAmount(), opposite, e.getAccountType(),
                    "Reversal (" + why + "): " + e.getDescription(), reversalRef);
        }
        log.info("[Ledger] reversed {} entries of {} ({})", original.size(), reference, why);
        return original.size();
    }

    /**
     * Serialise postings to one account. A failure to lock is a failure to post:
     * an entry chained from an unlocked read can silently corrupt the balance.
     */
    private void lockAccount(AccountType type, String id) {
        switch (type) {
            case AGENT -> agentRepo.findAndLockById(UUID.fromString(id))
                    .orElseThrow(() -> new IllegalStateException("No agent account " + id));
            case MERCHANT -> merchantRepo.findAndLockById(UUID.fromString(id))
                    .orElseThrow(() -> new IllegalStateException("No merchant account " + id));
            // No profile row to lock (the PLATFORM revenue account) — an advisory
            // lock held to the end of the transaction does the same job.
            default -> locks.lockAccount(type, id);
        }
    }

    private static void requireNonNegative(BigDecimal amount) {
        if (amount == null || amount.signum() < 0) {
            throw new IllegalArgumentException("Ledger amounts are never negative — the entry type says which way "
                    + "the money moves (got " + amount + ")");
        }
    }

    private static String money(BigDecimal v) {
        return v.setScale(2, RoundingMode.HALF_UP).toPlainString();
    }

    /** Fast read for display and liquidity checks — may come from the cache. Never use it to compute a new entry. */
    public BigDecimal getCurrentBalance(String accountId, String currency) {
        BigDecimal cached = balanceCache.getBalance(accountId, currency);
        if (cached != null) return cached;
        BigDecimal balance = ledgerBalance(accountId, currency);
        balanceCache.updateBalance(accountId, currency, balance);
        return balance;
    }

    /** Authoritative balance straight from the ledger — for decisions that move money. */
    public BigDecimal getLedgerBalance(String accountId, String currency) {
        return ledgerBalance(accountId, currency);
    }

    /** Authoritative balance straight from the ledger (latest entry's running total). */
    private BigDecimal ledgerBalance(String accountId, String currency) {
        Optional<LedgerEntry> latest = ledgerRepo.findTopByAccountIdAndCurrencyOrderByCreatedAtDescSeqDesc(accountId, currency);
        return latest.map(LedgerEntry::getBalanceAfter).orElse(BigDecimal.ZERO);
    }

    public org.springframework.data.domain.Page<LedgerEntry> getEntriesPage(String accountId, String currency,
                                                                            org.springframework.data.domain.Pageable pageable) {
        return ledgerRepo.findByAccountIdAndCurrency(accountId, currency, pageable);
    }

    public List<LedgerEntry> getEntriesForAccount(String accountId, String currency) {
        return ledgerRepo.findByAccountIdAndCurrencyOrderByCreatedAtDescSeqDesc(accountId, currency);
    }

    private LedgerEntry post(UUID txnId, AccountType accountType, String accountId,
                             String currency, LedgerEntryType type, BigDecimal amount,
                             BigDecimal balanceAfter, String description) {
        return post(txnId, accountType, accountId, currency, type, amount, balanceAfter, description, null);
    }

    private LedgerEntry post(UUID txnId, AccountType accountType, String accountId,
                             String currency, LedgerEntryType type, BigDecimal amount,
                             BigDecimal balanceAfter, String description, String reference) {
        LedgerEntry entry = new LedgerEntry();
        entry.setTransactionId(txnId);
        entry.setAccountType(accountType);
        entry.setAccountId(accountId);
        entry.setCurrency(currency);
        entry.setEntryType(type);
        entry.setAmount(amount);
        entry.setBalanceAfter(balanceAfter);
        entry.setDescription(description);
        entry.setReference(reference);

        LedgerEntry saved = ledgerRepo.save(entry);
        cacheAfterCommit(accountId, currency, balanceAfter);

        log.debug("   [Ledger] {} {} {} {} -> balance={}", type, amount, currency, accountId, balanceAfter);
        return saved;
    }

    /**
     * Publish the new balance to the cache only once the entry has committed; on
     * rollback, drop the key so the next read goes to the ledger. Several entries
     * for one account in the same transaction run in order, so the last one wins.
     */
    private void cacheAfterCommit(String accountId, String currency, BigDecimal balanceAfter) {
        if (!TransactionSynchronizationManager.isSynchronizationActive()) {
            balanceCache.updateBalance(accountId, currency, balanceAfter);
            return;
        }
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                balanceCache.updateBalance(accountId, currency, balanceAfter);
            }

            @Override
            public void afterCompletion(int status) {
                if (status != STATUS_COMMITTED) balanceCache.evict(accountId, currency);
            }
        });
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
