package com.fastkesh.entity;

public enum TransactionState {
    INIT,
    ASSIGNED,
    /** Customer says they have paid (or an unmatched sighting is being worked). The matcher is running. */
    PENDING_MATCH,
    VERIFIED,
    COMPLETED,
    EXPIRED,
    DISPUTED,
    REFUNDED
}
