package com.fastkesh.observability;

import com.fastkesh.crypto.TronClient;
import com.fastkesh.entity.PayoutStatus;
import com.fastkesh.entity.SightingStatus;
import com.fastkesh.entity.WalletSighting;
import com.fastkesh.repository.PayoutRequestRepository;
import com.fastkesh.repository.WalletSightingRepository;
import com.fastkesh.service.LedgerIntegrityService;
import io.micrometer.core.instrument.Gauge;
import io.micrometer.core.instrument.MeterRegistry;
import io.micrometer.core.instrument.Timer;
import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * OpsMetrics — the one place operational health is measured.
 *
 * <p>Publishes Micrometer meters (visible at {@code /actuator/metrics}) and
 * serves a plain JSON snapshot for the admin dashboard:
 * <ul>
 *   <li>{@code fastkesh.match.latency} — timer, p50/p95/p99. Sighting-sighted to
 *       transaction-matched.</li>
 *   <li>{@code fastkesh.sightings.recorded|matched|rejected} — counters (tagged).</li>
 *   <li>{@code fastkesh.sightings.unmatched} / {@code .unmatched.oldest.minutes} —
 *       gauges; the age one drives the stuck-confirmation alert.</li>
 *   <li>{@code fastkesh.settlements.pending.approval} — gauge.</li>
 *   <li>{@code fastkesh.settlements.inflight.usdt} — gauge; broadcast, unconfirmed.</li>
 *   <li>{@code fastkesh.settlements.hotwallet.usdt} — gauge; drives the low-balance
 *       alert. {@code NaN} when the client can't answer (mock / unconfigured).</li>
 * </ul>
 */
@Component
public class OpsMetrics {

    private static final Logger log = LoggerFactory.getLogger(OpsMetrics.class);

    private final MeterRegistry registry;
    private final WalletSightingRepository sightingRepo;
    private final PayoutRequestRepository payoutRepo;
    private final TronClient tron;

    @Value("${app.observability.unmatched-age-alert-minutes:15}")
    private long unmatchedAgeAlertMinutes;

    @Value("${app.observability.hot-wallet-low-usdt:500}")
    private BigDecimal hotWalletLowUsdt;

    private Timer matchLatency;
    private final LedgerIntegrityService ledgerIntegrity;

    public OpsMetrics(MeterRegistry registry,
                      WalletSightingRepository sightingRepo,
                      PayoutRequestRepository payoutRepo,
                      TronClient tron,
                      LedgerIntegrityService ledgerIntegrity) {
        this.registry = registry;
        this.sightingRepo = sightingRepo;
        this.payoutRepo = payoutRepo;
        this.tron = tron;
        this.ledgerIntegrity = ledgerIntegrity;
    }

    @PostConstruct
    void register() {
        matchLatency = Timer.builder("fastkesh.match.latency")
                .description("Time from a wallet sighting being sighted to the transaction it matched being completed")
                .publishPercentiles(0.5, 0.95, 0.99)
                .publishPercentileHistogram()
                .register(registry);

        Gauge.builder("fastkesh.sightings.unmatched", this, m -> m.unmatchedCount())
                .description("Wallet sightings still awaiting a match")
                .register(registry);
        Gauge.builder("fastkesh.sightings.unmatched.oldest.minutes", this, m -> m.oldestUnmatchedMinutes())
                .description("Age of the oldest unmatched wallet sighting, in minutes")
                .register(registry);
        Gauge.builder("fastkesh.settlements.pending.approval", this, m -> m.pendingApprovalCount())
                .description("Crypto settlement requests waiting for an admin decision")
                .register(registry);
        Gauge.builder("fastkesh.settlements.inflight.usdt", this, m -> m.inFlightUsdt().doubleValue())
                .description("USDT broadcast on-chain and not yet confirmed")
                .register(registry);
        Gauge.builder("fastkesh.settlements.hotwallet.usdt", this, m -> {
                    BigDecimal b = m.hotWalletUsdt();
                    return b == null ? Double.NaN : b.doubleValue();
                })
                .description("USDT balance of the platform hot wallet (NaN if unknown)")
                .register(registry);
    }

    // ── Recording hooks (called from MatchingEngine) ─────────────────────────

    public void sightingRecorded(String source) {
        registry.counter("fastkesh.sightings.recorded", "source", safe(source)).increment();
    }

    public void sightingMatched(String source) {
        registry.counter("fastkesh.sightings.matched", "source", safe(source)).increment();
    }

    /** A sighting we could identify but would not complete (e.g. amount mismatch on the official rail). */
    public void sightingRejected(String reason) {
        registry.counter("fastkesh.sightings.rejected", "reason", safe(reason)).increment();
    }

    public void recordMatchLatency(WalletSighting s) {
        if (s == null || s.getSightedAt() == null) return;
        Duration d = Duration.between(s.getSightedAt(), LocalDateTime.now());
        if (d.isNegative()) d = Duration.ZERO;
        matchLatency.record(d);
    }

    // ── Snapshot for the admin dashboard ────────────────────────────────────

    public Map<String, Object> snapshot() {
        long unmatched = unmatchedCount();
        long oldestMin = oldestUnmatchedMinutes();
        long pendingApproval = pendingApprovalCount();
        BigDecimal inFlight = inFlightUsdt();
        BigDecimal hot = hotWalletUsdt();
        long failed24h = payoutRepo.countByStatusInAndUpdatedAtAfter(
                List.of(PayoutStatus.FAILED, PayoutStatus.REJECTED), LocalDateTime.now().minusHours(24));

        List<String> alerts = new ArrayList<>();
        if (oldestMin >= unmatchedAgeAlertMinutes) {
            alerts.add("Oldest unmatched sighting is " + oldestMin + " min old (>= " + unmatchedAgeAlertMinutes
                    + "). A confirmation may be stuck — check the wallet sightings monitor.");
        }
        LedgerIntegrityService.Report integrity = ledgerIntegrity.lastReport();
        if (integrity != null && !integrity.ok()) {
            alerts.add("Ledger integrity check found " + integrity.chainBreakCount() + " balance-chain break(s) and "
                    + integrity.swapAnomalyCount() + " malformed payment swap(s). Balances may be wrong — "
                    + "see GET /api/admin/ledger/integrity before moving more money.");
        }
        if (hot != null && hot.compareTo(hotWalletLowUsdt) < 0) {
            alerts.add("Hot wallet USDT balance is " + hot.toPlainString() + " (< " + hotWalletLowUsdt.toPlainString()
                    + "). Top it up or settlements will start failing at broadcast.");
        }

        Map<String, Object> latency = new LinkedHashMap<>();
        latency.put("count", matchLatency.count());
        latency.put("meanMs", round(matchLatency.mean(java.util.concurrent.TimeUnit.MILLISECONDS)));
        latency.put("maxMs", round(matchLatency.max(java.util.concurrent.TimeUnit.MILLISECONDS)));

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("matchLatency", latency);
        out.put("sightingsUnmatched", unmatched);
        out.put("sightingsUnmatchedOldestMinutes", oldestMin);
        out.put("settlementsPendingApproval", pendingApproval);
        out.put("settlementsInFlightUsdt", inFlight);
        out.put("settlementsFailedLast24h", failed24h);
        out.put("hotWalletUsdt", hot);            // null => unknown (mock / unconfigured)
        out.put("ledgerIntegrity", ledgerIntegrity.summary());
        out.put("alerts", alerts);
        out.put("generatedAt", LocalDateTime.now().toString());
        return out;
    }

    // ── Gauge suppliers ────────────────────────────────────────────────────

    long unmatchedCount() {
        try {
            return sightingRepo.countByStatus(SightingStatus.UNMATCHED);
        } catch (RuntimeException e) {
            return 0L;
        }
    }

    long oldestUnmatchedMinutes() {
        try {
            return sightingRepo.findFirstByStatusOrderBySightedAtAsc(SightingStatus.UNMATCHED)
                    .map(s -> Math.max(0, Duration.between(s.getSightedAt(), LocalDateTime.now()).toMinutes()))
                    .orElse(0L);
        } catch (RuntimeException e) {
            return 0L;
        }
    }

    long pendingApprovalCount() {
        try {
            return payoutRepo.countByStatus(PayoutStatus.REQUESTED);
        } catch (RuntimeException e) {
            return 0L;
        }
    }

    BigDecimal inFlightUsdt() {
        try {
            BigDecimal v = payoutRepo.inFlightTokenAmount();
            return v != null ? v : BigDecimal.ZERO;
        } catch (RuntimeException e) {
            return BigDecimal.ZERO;
        }
    }

    /** @return the hot wallet USDT balance, or {@code null} when it cannot be determined. */
    BigDecimal hotWalletUsdt() {
        try {
            return tron.hotWalletUsdtBalance().orElse(null);
        } catch (RuntimeException e) {
            log.warn("[OpsMetrics] hot wallet balance lookup failed: {}", e.getMessage());
            return null;
        }
    }

    private static String safe(String s) {
        return (s == null || s.isBlank()) ? "unknown" : s;
    }

    private static Double round(double d) {
        return Double.isNaN(d) ? null : Math.round(d * 100.0) / 100.0;
    }
}
