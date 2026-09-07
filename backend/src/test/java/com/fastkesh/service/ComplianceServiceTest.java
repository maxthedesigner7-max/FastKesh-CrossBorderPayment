package com.fastkesh.service;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class ComplianceServiceTest {

    private final ComplianceService svc = new ComplianceService(
            "gambling,betting,casino,adult,forex,binary-options,crypto-exchange");

    @Test
    void blocksExactProhibitedCategories() {
        assertThat(svc.isProhibited("gambling")).isTrue();
        assertThat(svc.isProhibited("Betting")).isTrue();
        assertThat(svc.isProhibited("CRYPTO EXCHANGE")).isTrue();   // normalised to crypto-exchange
        assertThat(svc.isProhibited("binary_options")).isTrue();
    }

    @Test
    void blocksWhenTheCategoryContainsAProhibitedTerm() {
        assertThat(svc.isProhibited("online-casino-platform")).isTrue();
        assertThat(svc.isProhibited("sports betting site")).isTrue();
        assertThat(svc.isProhibited("adult-content")).isTrue();
    }

    @Test
    void allowsOrdinaryBusinesses() {
        assertThat(svc.isProhibited("ecommerce")).isFalse();
        assertThat(svc.isProhibited("SaaS")).isFalse();
        assertThat(svc.isProhibited("education")).isFalse();
        assertThat(svc.isProhibited("digital goods")).isFalse();
        assertThat(svc.isProhibited("")).isFalse();
        assertThat(svc.isProhibited(null)).isFalse();
    }

    @Test
    void exposesTheList() {
        assertThat(svc.prohibitedCategories()).contains("gambling", "forex").isSorted();
    }
}
