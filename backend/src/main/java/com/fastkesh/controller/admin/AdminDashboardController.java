package com.fastkesh.controller.admin;

import com.fastkesh.entity.Merchant;
import com.fastkesh.entity.MerchantStatus;
import com.fastkesh.entity.Transaction;
import com.fastkesh.entity.TransactionState;
import com.fastkesh.repository.AgentProfileRepository;
import com.fastkesh.repository.MerchantRepository;
import com.fastkesh.repository.TransactionRepository;
import com.fastkesh.service.AnalyticsService;
import com.fastkesh.service.LedgerService;
import com.fastkesh.service.ReportingService;
import com.fastkesh.service.RiskService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * AdminDashboardController — headline numbers for the Treasury Console.
 *
 * All figures are derived from real ledger / transaction data. Trend
 * comparisons and live infra load are intentionally NOT synthesised here — the
 * portal shows a metric only when there is real data behind it.
 */
@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
public class AdminDashboardController {

    /** Share of the platform spread paid out to partners (agents + merchants). */
    private static final BigDecimal PARTNER_SHARE = new BigDecimal("0.93");

    private final MerchantRepository merchantRepo;
    private final LedgerService ledgerService;
    private final TransactionRepository txnRepo;
    private final AgentProfileRepository agentRepo;
    private final RiskService riskService;
    private final ReportingService reportingService;
    private final AnalyticsService analyticsService;

    @GetMapping("/reports/transactions/csv")
    public ResponseEntity<String> downloadTransactionReport() {
        return ResponseEntity.ok()
                .header("Content-Disposition", "attachment; filename=transactions_report.csv")
                .header("Content-Type", "text/csv")
                .body(reportingService.generateTransactionCsv());
    }

    @GetMapping("/dashboard")
    public ResponseEntity<?> getDashboard() {
        List<Merchant> merchants = merchantRepo.findAll();
        Map<UUID, String> merchantNames = merchants.stream()
                .filter(m -> m.getId() != null)
                .collect(Collectors.toMap(Merchant::getId, Merchant::getBusinessName, (a, b) -> a));

        LocalDateTime sevenDaysAgo = LocalDateTime.now().minusDays(7);
        Map<String, Object> metrics = analyticsService.getBasicMetrics(null, true, sevenDaysAgo);
        List<Map<String, Object>> volumeTrends = analyticsService.getVolumeTrends(null, 7, true);
        Map<String, BigDecimal> currencyDist = analyticsService.getCorridorDistribution(null, true);

        BigDecimal platformBalance = ledgerService.getCurrentBalance("PLATFORM", "USD");

        List<Map<String, Object>> recentTxns = new ArrayList<>();
        for (Transaction t : txnRepo.findTop5ByOrderByCreatedAtDesc()) {
            Map<String, Object> map = new HashMap<>();
            map.put("id", t.getId());
            map.put("externalId", t.getExternalId());
            map.put("bdtAmount", t.getLocalAmount());
            map.put("usdAmount", t.getUsdAmount());
            map.put("state", t.getState() != null ? t.getState().name() : "INIT");
            map.put("merchantName", merchantNames.getOrDefault(t.getMerchantId(), "Unknown Merchant"));
            map.put("createdAt", t.getCreatedAt());
            recentTxns.add(map);
        }

        BigDecimal totalSpread = (BigDecimal) metrics.getOrDefault("totalSpread", BigDecimal.ZERO);
        BigDecimal partnerCommissions = totalSpread.multiply(PARTNER_SHARE).setScale(2, RoundingMode.HALF_UP);
        BigDecimal netRevenue = totalSpread.subtract(partnerCommissions);

        List<Transaction> last7DaysTxns = txnRepo.findByCreatedAtAfter(sevenDaysAgo);

        List<Map<String, Object>> txnsByStatus = last7DaysTxns.stream()
                .filter(t -> t.getState() != null)
                .collect(Collectors.groupingBy(Transaction::getState, Collectors.counting()))
                .entrySet().stream()
                .map(e -> {
                    Map<String, Object> m = new HashMap<>();
                    m.put("status", e.getKey().name());
                    m.put("count", e.getValue());
                    return m;
                })
                .collect(Collectors.toList());

        List<Map<String, Object>> topCorridors = currencyDist.entrySet().stream()
                .map(e -> {
                    Map<String, Object> m = new HashMap<>();
                    m.put("code", e.getKey());
                    m.put("volume", e.getValue());
                    return m;
                })
                .sorted((a, b) -> ((BigDecimal) b.get("volume")).compareTo((BigDecimal) a.get("volume")))
                .limit(5)
                .collect(Collectors.toList());

        Map<String, Object> response = new HashMap<>();
        response.put("totalMerchants", (long) merchants.size());
        response.put("activeMerchants", merchants.stream().filter(m -> m.getStatus() == MerchantStatus.ACTIVE).count());
        response.put("totalTransactions", metrics.get("totalTransactions"));
        response.put("completedTransactions", metrics.get("completedTransactions"));
        response.put("platformBalanceUsd", platformBalance);
        response.put("activeAgents", agentRepo.count());
        response.put("grossVolume7d_bdt", metrics.get("totalVolume"));
        response.put("partnerCommissions7d", partnerCommissions);
        response.put("netRevenue7d", netRevenue);
        response.put("volumeTrends", volumeTrends);
        response.put("currencyDistribution", currencyDist);
        response.put("recentTransactions", recentTxns);
        response.put("transactionsByStatus", txnsByStatus);
        response.put("topCorridors", topCorridors);

        return ResponseEntity.ok(response);
    }

    @GetMapping("/analytics/corridors")
    public ResponseEntity<?> getCorridorAnalytics() {
        Map<String, Map<String, Object>> corridorStats = txnRepo.findAll().stream()
                .collect(Collectors.groupingBy(
                        Transaction::getTargetCurrency,
                        Collectors.collectingAndThen(Collectors.toList(), list -> {
                            BigDecimal totalBdt = list.stream()
                                    .map(t -> t.getLocalAmount() != null ? t.getLocalAmount() : BigDecimal.ZERO)
                                    .reduce(BigDecimal.ZERO, BigDecimal::add);
                            Map<String, Object> m = new HashMap<>();
                            m.put("volumeBdt", totalBdt);
                            m.put("txnCount", (long) list.size());
                            return m;
                        })));
        return ResponseEntity.ok(corridorStats);
    }

    @GetMapping("/analytics/forecast")
    public ResponseEntity<?> getForecast() {
        LocalDateTime now = LocalDateTime.now();
        LocalDateTime sevenDaysAgo = now.minusDays(7);
        LocalDateTime fourteenDaysAgo = now.minusDays(14);

        List<Transaction> txns = txnRepo.findByCreatedAtAfter(fourteenDaysAgo);

        BigDecimal thisWeek = sumLocal(txns.stream().filter(t -> t.getCreatedAt().isAfter(sevenDaysAgo)));
        BigDecimal lastWeek = sumLocal(txns.stream()
                .filter(t -> t.getCreatedAt().isAfter(fourteenDaysAgo) && t.getCreatedAt().isBefore(sevenDaysAgo)));

        BigDecimal projectedNextWeek = lastWeek.compareTo(BigDecimal.ZERO) > 0
                ? thisWeek.multiply(thisWeek.divide(lastWeek, 4, RoundingMode.HALF_UP))
                : thisWeek;

        Map<String, Object> response = new HashMap<>();
        response.put("currentWeekVolume", thisWeek);
        response.put("previousWeekVolume", lastWeek);
        response.put("projectedNextWeekVolume", projectedNextWeek);
        response.put("confidence", thisWeek.compareTo(BigDecimal.ZERO) > 0 ? "HIGH" : "LOW");
        return ResponseEntity.ok(response);
    }

    @GetMapping("/risk/alerts")
    public ResponseEntity<?> getRiskAlerts() {
        return ResponseEntity.ok(riskService.getOpenAlerts());
    }

    private static BigDecimal sumLocal(java.util.stream.Stream<Transaction> txns) {
        return txns.map(t -> t.getLocalAmount() != null ? t.getLocalAmount() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }
}
