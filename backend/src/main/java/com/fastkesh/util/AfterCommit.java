package com.fastkesh.util;

import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

/**
 * Defers a side effect that leaves the process (a webhook, a push) until the
 * current database transaction has committed, and drops it if the transaction
 * rolls back. Without this an {@code @Async} webhook fires the moment it is
 * called — before the state it announces is visible, or even if it never is.
 */
public final class AfterCommit {

    private AfterCommit() {}

    /** Run after the surrounding transaction commits; immediately when there is none. */
    public static void run(Runnable action) {
        if (!TransactionSynchronizationManager.isSynchronizationActive()) {
            action.run();
            return;
        }
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                action.run();
            }
        });
    }
}
