package com.fastkesh.dto.response;

import java.math.BigDecimal;
import java.util.List;

/** Ledger-derived available balances for an account, one row per currency. */
public record BalancesResponse(String accountLabel, List<CurrencyBalance> balances) {

    public record CurrencyBalance(String currency, BigDecimal available) {}
}
