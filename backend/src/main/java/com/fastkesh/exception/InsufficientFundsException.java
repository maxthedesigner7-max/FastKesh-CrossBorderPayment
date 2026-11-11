package com.fastkesh.exception;

import java.math.BigDecimal;
import java.math.RoundingMode;

/**
 * A debit the ledger cannot cover. It is an {@link IllegalArgumentException}, so
 * every endpoint answers it the way it always answered "insufficient balance":
 * 400 with the message.
 */
public class InsufficientFundsException extends IllegalArgumentException {

    private final BigDecimal available;
    private final BigDecimal requested;

    public InsufficientFundsException(String currency, BigDecimal available, BigDecimal requested) {
        super("insufficient balance: available " + available.setScale(2, RoundingMode.DOWN).toPlainString()
                + " " + currency + ", requested " + requested.setScale(2, RoundingMode.HALF_UP).toPlainString());
        this.available = available;
        this.requested = requested;
    }

    public BigDecimal getAvailable() {
        return available;
    }

    public BigDecimal getRequested() {
        return requested;
    }
}
