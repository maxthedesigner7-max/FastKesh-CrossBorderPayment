package com.fastkesh.service;

import com.fastkesh.entity.AccountType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.PreparedStatementSetter;
import org.springframework.jdbc.core.ResultSetExtractor;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionSynchronizationManager;

/**
 * Transaction-scoped Postgres advisory locks for ledger state that has no row of
 * its own to lock. Each one is held until the surrounding database transaction
 * commits or rolls back, exactly like a row lock.
 *
 * <ul>
 *   <li>{@link #lockAccount} — a ledger account without a profile row (the
 *       PLATFORM revenue account), so two postings cannot both chain from the same
 *       running balance.</li>
 *   <li>{@link #lockAgentFloatAllocation} — the promise of agent float to open
 *       payments. Taken by everything that adds a promise (assigning a payment to
 *       an agent) or spends float that no open payment holds (a float withdrawal,
 *       completing a payment whose hold has lapsed), so the float promised to an
 *       agent's open payments never exceeds what the agent actually has.</li>
 * </ul>
 */
@Component
public class LedgerLocks {

    private static final String ADVISORY_LOCK = "SELECT pg_advisory_xact_lock(hashtextextended(?, 0))";

    private final JdbcTemplate jdbc;

    public LedgerLocks(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public void lockAccount(AccountType type, String accountId) {
        advisoryLock("ledger-account:" + type + ":" + accountId);
    }

    public void lockAgentFloatAllocation() {
        advisoryLock("agent-float-allocation");
    }

    private void advisoryLock(String key) {
        if (!TransactionSynchronizationManager.isActualTransactionActive()) {
            // Outside a transaction the lock would be released the moment it is taken.
            throw new IllegalStateException("Ledger lock '" + key + "' needs an active database transaction");
        }
        jdbc.query(ADVISORY_LOCK, (PreparedStatementSetter) ps -> ps.setString(1, key),
                (ResultSetExtractor<Void>) rs -> null);
    }
}
