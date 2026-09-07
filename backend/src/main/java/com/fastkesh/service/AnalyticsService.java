package com.fastkesh.service;

import com.fastkesh.entity.Transaction;
import com.fastkesh.entity.TransactionState;
import com.fastkesh.repository.TransactionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class AnalyticsService {

    private final TransactionRepository txnRepo;

    /**
     * Transactions for an owner (a merchant, or every merchant when {@code isAdmin}),
     * optionally bounded to those created after {@code since}. The {@code since} bound
     * is pushed into the query so we never load the full table for a windowed metric.
     */
    private List<Transaction> load(UUID ownerId, boolean isAdmin, LocalDateTime since) {
        if (since != null) {
            return isAdmin ? txnRepo.findByCreatedAtAfter(since)
                           : txnRepo.findByMerchantIdAndCreatedAtAfter(ownerId, since);
        }
        return isAdmin ? txnRepo.findAll()
                       : txnRepo.findByMerchantIdOrderByCreatedAtDesc(ownerId);
    }

    public Map<String, Object> getBasicMetrics(UUID ownerId, boolean isAdmin, LocalDateTime since) {
        List<Transaction> txns = load(ownerId, isAdmin, since);

        long total = txns.size();
        long completed = txns.stream().filter(t -> t.getState() == TransactionState.COMPLETED).count();
        double successRate = total > 0 ? (double) completed / total * 100 : 100.0;

        BigDecimal totalVolume = txns.stream()
                .filter(t -> t.getState() == TransactionState.COMPLETED)
                .map(t -> t.getLocalAmount() != null ? t.getLocalAmount() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal partnerCommissions = txns.stream()
                .filter(t -> t.getState() == TransactionState.COMPLETED)
                .map(t -> t.getSpread() != null ? t.getSpread() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        Map<String, Object> metrics = new HashMap<>();
        metrics.put("totalTransactions", total);
        metrics.put("completedTransactions", completed);
        metrics.put("successRate", Math.round(successRate * 10) / 10.0);
        metrics.put("totalVolume", totalVolume);
        metrics.put("totalSpread", partnerCommissions);
        return metrics;
    }

    public List<Map<String, Object>> getVolumeTrends(UUID ownerId, int days, boolean isAdmin) {
        LocalDateTime start = LocalDateTime.now().minusDays(days);
        List<Transaction> txns = load(ownerId, isAdmin, start);

        List<Map<String, Object>> trends = new ArrayList<>();
        for (int i = days - 1; i >= 0; i--) {
            LocalDate date = LocalDate.now().minusDays(i);
            BigDecimal dayVolume = txns.stream()
                    .filter(t -> t.getCreatedAt().toLocalDate().equals(date))
                    .map(t -> t.getLocalAmount() != null ? t.getLocalAmount() : BigDecimal.ZERO)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);

            Map<String, Object> map = new HashMap<>();
            map.put("date", date.toString());
            map.put("value", dayVolume);
            trends.add(map);
        }
        return trends;
    }

    public Map<String, Object> getForecast(UUID ownerId, boolean isAdmin) {
        LocalDateTime now = LocalDateTime.now();
        List<Transaction> txns = load(ownerId, isAdmin, now.minusDays(14));

        BigDecimal last7Days = txns.stream()
                .filter(t -> t.getCreatedAt().isAfter(now.minusDays(7)) && t.getState() == TransactionState.COMPLETED)
                .map(t -> t.getLocalAmount() != null ? t.getLocalAmount() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal prev7Days = txns.stream()
                .filter(t -> t.getCreatedAt().isBefore(now.minusDays(7))
                        && t.getCreatedAt().isAfter(now.minusDays(14))
                        && t.getState() == TransactionState.COMPLETED)
                .map(t -> t.getLocalAmount() != null ? t.getLocalAmount() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal growth = BigDecimal.ONE;
        if (prev7Days.compareTo(BigDecimal.ZERO) > 0) {
            growth = last7Days.divide(prev7Days, 4, RoundingMode.HALF_UP);
        }
        BigDecimal forecast = last7Days.multiply(growth).setScale(2, RoundingMode.HALF_UP);

        Map<String, Object> res = new HashMap<>();
        res.put("projectedNextWeek", forecast);
        res.put("growthMultiplier", growth);
        res.put("confidence", last7Days.compareTo(BigDecimal.ZERO) > 0 ? "HIGH" : "LOW");
        return res;
    }

    public Map<String, BigDecimal> getCorridorDistribution(UUID ownerId, boolean isAdmin) {
        List<Transaction> txns = load(ownerId, isAdmin, null);
        return txns.stream()
                .filter(t -> t.getState() == TransactionState.COMPLETED)
                .collect(Collectors.groupingBy(
                        Transaction::getTargetCurrency,
                        Collectors.reducing(BigDecimal.ZERO,
                                t -> t.getLocalAmount() != null ? t.getLocalAmount() : BigDecimal.ZERO,
                                BigDecimal::add)));
    }
}
