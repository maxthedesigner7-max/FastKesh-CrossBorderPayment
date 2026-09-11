package com.fastkesh.controller.admin;

import com.fastkesh.dto.response.BalancesResponse.CurrencyBalance;
import com.fastkesh.dto.response.BalancesResponse;
import com.fastkesh.dto.response.PageResponse;
import com.fastkesh.entity.LedgerEntry;
import com.fastkesh.service.LedgerService;
import com.fastkesh.util.Paging;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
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
    public PageResponse<LedgerEntry> recentLedger(@RequestParam(defaultValue = "USD") String currency,
                                                  @RequestParam(required = false) Integer page,
                                                  @RequestParam(required = false) Integer size) {
        // Was: load the platform's entire ledger, keep 50. Now one page, newest first.
        return PageResponse.of(ledgerService.getEntriesPage("PLATFORM", currency.toUpperCase(),
                Paging.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt", "seq"))));
    }
}
