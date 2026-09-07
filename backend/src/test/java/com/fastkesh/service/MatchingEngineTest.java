package com.fastkesh.service;

import com.fastkesh.entity.Transaction;
import com.fastkesh.entity.WalletSighting;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Guards the amount check the official-API (bKash/Nagad/Rocket) rail applies before
 * it completes a swap on a provider-echoed reference. The reference says <em>which</em>
 * transaction; the amount the provider actually processed must still be what we asked
 * for, or a partial / mis-set payment would credit the merchant in full.
 */
class MatchingEngineTest {

    private static Transaction txn(String localAmount) {
        Transaction t = new Transaction();
        t.setLocalAmount(localAmount == null ? null : new BigDecimal(localAmount));
        return t;
    }

    private static WalletSighting sighting(String amount) {
        WalletSighting s = new WalletSighting();
        s.setAmount(amount == null ? null : new BigDecimal(amount));
        return s;
    }

    @Test
    void exactAmountIsWithinTolerance() {
        assertThat(MatchingEngine.amountWithinTolerance(txn("1234.57"), sighting("1234.57"))).isTrue();
    }

    @Test
    void subUnitRoundingDifferenceIsWithinTolerance() {
        assertThat(MatchingEngine.amountWithinTolerance(txn("1234.57"), sighting("1234.00"))).isTrue();
        assertThat(MatchingEngine.amountWithinTolerance(txn("1234.00"), sighting("1235.00"))).isTrue();
    }

    @Test
    void aShortPaymentIsRejected() {
        // customer paid 1000 against a 1234.57 intent — must NOT complete
        assertThat(MatchingEngine.amountWithinTolerance(txn("1234.57"), sighting("1000.00"))).isFalse();
    }

    @Test
    void anOverpaymentBeyondToleranceIsRejected() {
        assertThat(MatchingEngine.amountWithinTolerance(txn("1234.57"), sighting("5000.00"))).isFalse();
    }

    @Test
    void aMissingAmountOnEitherSideIsRejected() {
        assertThat(MatchingEngine.amountWithinTolerance(txn(null), sighting("1234.57"))).isFalse();
        assertThat(MatchingEngine.amountWithinTolerance(txn("1234.57"), sighting(null))).isFalse();
    }

    @Test
    void toleranceBoundaryIsInclusive() {
        // exactly AMOUNT_TOLERANCE apart still matches
        BigDecimal expected = new BigDecimal("1000.00");
        BigDecimal off = expected.add(MatchingEngine.AMOUNT_TOLERANCE);
        Transaction t = new Transaction();
        t.setLocalAmount(expected);
        WalletSighting s = new WalletSighting();
        s.setAmount(off);
        assertThat(MatchingEngine.amountWithinTolerance(t, s)).isTrue();
    }
}
