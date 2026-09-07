package com.fastkesh.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.util.Arrays;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * ComplianceService — the "which businesses we will not onboard" gate.
 *
 * The list is config (app.compliance.prohibited-categories). This is a
 * compliance-ready aggregator, not a grey-zone one: gambling / betting / adult /
 * unlicensed forex etc. are refused at application time.
 */
@Service
@Slf4j
public class ComplianceService {

    private final Set<String> prohibited;

    public ComplianceService(
            @Value("${app.compliance.prohibited-categories:gambling,betting,casino,lottery,adult,forex,binary-options,crypto-exchange,unlicensed-lending}")
            String csv) {
        this.prohibited = Arrays.stream(csv.split(","))
                .map(ComplianceService::normalise)
                .filter(s -> !s.isEmpty())
                .collect(Collectors.toUnmodifiableSet());
        log.info("[Compliance] prohibited categories: {}", prohibited);
    }

    /** True if this business category cannot be onboarded. */
    public boolean isProhibited(String category) {
        if (category == null || category.isBlank()) return false;
        String c = normalise(category);
        return prohibited.stream().anyMatch(p -> c.equals(p) || c.contains(p));
    }

    public List<String> prohibitedCategories() {
        return prohibited.stream().sorted().toList();
    }

    private static String normalise(String s) {
        return s == null ? "" : s.trim().toLowerCase().replaceAll("[\\s_]+", "-");
    }
}
