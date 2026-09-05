package com.fastkesh.entity;

public enum PayoutStatus {
    /** Created, USD reserved on the merchant ledger, awaiting approval. */
    REQUESTED,
    /** Cleared for broadcast (auto for small amounts, else by an admin). */
    APPROVED,
    /** Broadcast to the chain; waiting for confirmations. */
    SUBMITTED,
    /** Enough confirmations — funds have left the platform. Terminal. */
    CONFIRMED,
    /** Validation, broadcast or on-chain failure — the reserve was credited back. Terminal. */
    FAILED,
    /** An admin declined it — the reserve was credited back. Terminal. */
    REJECTED
}
