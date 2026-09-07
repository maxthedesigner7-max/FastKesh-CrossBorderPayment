package com.fastkesh.dto.response;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * A derived "customer" — a distinct payout recipient (bKash/Nagad/bank number),
 * aggregated from merchant withdrawals. This platform has no standalone customer
 * entity for inbound payments, so this is the closest real view.
 */
public record CustomerView(
        String name,
        String phone,
        String preferredMethod,
        long payoutCount,
        BigDecimal totalPaidOut,
        String currency,
        LocalDateTime lastSeen
) {}
