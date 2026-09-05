package com.fastkesh.service;

import org.junit.jupiter.api.Test;

import java.math.BigDecimal;

import static org.assertj.core.api.Assertions.assertThat;

class TransactionOrchestratorTest {

    @Test
    void uniqueLocalAmount_roundsUpToWholeTakaThenAddsAPaisaMarker() {
        BigDecimal r = TransactionOrchestrator.uniqueLocalAmount(new BigDecimal("1234.56"), "order-1");
        // whole part is ceil(1234.56) = 1235; fractional part is a 1..99 paisa marker
        assertThat(r.setScale(0, java.math.RoundingMode.DOWN)).isEqualByComparingTo("1235");
        BigDecimal paisa = r.subtract(new BigDecimal("1235")).movePointRight(2);
        assertThat(paisa.intValueExact()).isBetween(1, 99);
    }

    @Test
    void uniqueLocalAmount_isDeterministicForTheSameExternalId() {
        BigDecimal a = TransactionOrchestrator.uniqueLocalAmount(new BigDecimal("500.00"), "ext-abc");
        BigDecimal b = TransactionOrchestrator.uniqueLocalAmount(new BigDecimal("500.00"), "ext-abc");
        assertThat(a).isEqualByComparingTo(b);
    }

    @Test
    void uniqueLocalAmount_paisaMarkerIsDerivedFromTheExternalId() {
        String ext = "order-42";
        int expectedMarker = 1 + Math.floorMod(ext.hashCode(), 99);
        BigDecimal r = TransactionOrchestrator.uniqueLocalAmount(new BigDecimal("1000.00"), ext);
        BigDecimal paisa = r.subtract(new BigDecimal("1000")).movePointRight(2);
        assertThat(paisa.intValueExact()).isEqualTo(expectedMarker);
    }

    @Test
    void uniqueLocalAmount_spreadsAcrossManyBuckets() {
        java.util.Set<BigDecimal> seen = new java.util.HashSet<>();
        for (int i = 0; i < 40; i++) {
            seen.add(TransactionOrchestrator.uniqueLocalAmount(new BigDecimal("500.00"), "ext-" + i));
        }
        assertThat(seen.size()).isGreaterThan(20);
    }

    @Test
    void uniqueLocalAmount_neverUnderchargesRelativeToTheNominal() {
        BigDecimal nominal = new BigDecimal("999.01");
        BigDecimal r = TransactionOrchestrator.uniqueLocalAmount(nominal, "ext-x");
        assertThat(r).isGreaterThanOrEqualTo(nominal);
    }
}
