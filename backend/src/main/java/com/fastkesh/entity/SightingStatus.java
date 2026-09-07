package com.fastkesh.entity;

public enum SightingStatus {
    /** Recorded, not yet tied to a transaction. */
    UNMATCHED,
    /** Tied to exactly one transaction, which has been (or is being) completed. */
    MATCHED,
    /** Deliberately not actionable (e.g. reporting agent phone not recognised). */
    IGNORED,
    /** A re-post of an event already recorded under the same (provider, trxId). */
    DUPLICATE
}
