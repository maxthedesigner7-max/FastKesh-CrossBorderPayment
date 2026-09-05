package com.fastkesh.controller.admin;

import com.fastkesh.dto.response.BalancesResponse;
import com.fastkesh.dto.response.BalancesResponse.CurrencyBalance;
import com.fastkesh.entity.LedgerEntry;
import com.fastkesh.service.LedgerService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/** Platform treasury balances, derived from the ledger. */
@RestController
@RequestMapping("/api/admin/balances")
@RequiredArgsConstructor
public class AdminBalanceController {

    // Bangladesh corridor: USD settlement currency + BDT local currency.
    private static final List<String> CURRENCIES = List.of("USD", "BDT");

    private final LedgerService ledgerService;

    @GetMapping
    public BalancesResponse platformBalances() {
        List<CurrencyBalance> rows = CURRENCIES.stream()
                .map(ccy -> new CurrencyBalance(ccy, ledgerService.getCurrentBalance("PLATFORM", ccy)))
                .toList();
        return new BalancesResponse("Platform Treasury", rows);
    }

    @GetMapping("/ledger")
    public List<LedgerEntry> recentLedger(@RequestParam(defaultValue = "USD") String currency) {
        List<LedgerEntry> all = ledgerService.getEntriesForAccount("PLATFORM", currency);
        return all.size() > 50 ? all.subList(0, 50) : all;
    }
}
