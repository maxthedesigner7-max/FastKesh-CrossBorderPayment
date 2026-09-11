package com.fastkesh.service;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micrometer.core.instrument.Gauge;
import io.micrometer.core.instrument.MeterRegistry;
import jakarta.annotation.PostConstruct;
import lombok.extern.slf4j.Slf4j;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * Proves the ledger is internally consistent — the check a money system should
 * never be without.
 *
 * <ol>
 *   <li><b>Running-balance chain.</b> An account's balance is the
 *       {@code balance_after} of its latest entry, so every entry must equal the
 *       previous one ± its amount (in {@code created_at, seq} order). A break
 *       means a balance was computed from something other than the ledger — e.g.
 *       a stale cache — and every later figure for that account is off.</li>
 *   <li><b>Atomic swaps.</b> A COMPLETED payment has exactly one swap (3 entries,
 *       or 6 with commission). Any other count is a double or partial post; entries
 *       on a payment that never completed mean money moved without a payment.</li>
 * </ol>
 *
 * Runs every 15 minutes (and on demand from the admin API); the last result is
 * exported as the {@code fastkesh.ledger.integrity.problems} gauge and raised as
 * an ops alert.
 */
@Service
@Slf4j
public class LedgerIntegrityService {

    private static final int SAMPLE = 50;

    private static final String CHAIN_BREAKS = """
            WITH ordered AS (
                SELECT id, account_id, currency, created_at, amount, entry_type, balance_after,
                       LAG(balance_after) OVER (PARTITION BY account_id, currency ORDER BY created_at, seq) AS prev
                  FROM ledger_entries)
            SELECT id, account_id, currency, created_at, entry_type, amount, balance_after,
                   COALESCE(prev, 0) + CASE WHEN entry_type = 'CREDIT' THEN amount ELSE -amount END AS expected
              FROM ordered
             WHERE balance_after <> COALESCE(prev, 0) + CASE WHEN entry_type = 'CREDIT' THEN amount ELSE -amount END
             ORDER BY created_at
            """;

    private static final String SWAP_ANOMALIES = """
            SELECT t.id, t.external_id, t.state, COUNT(e.id) AS entries
              FROM transactions t
              LEFT JOIN ledger_entries e ON e.transaction_id = t.id
             GROUP BY t.id, t.external_id, t.state
            HAVING (t.state = 'COMPLETED' AND COUNT(e.id) NOT IN (3, 6))
                OR (t.state IN ('INIT', 'ASSIGNED', 'PENDING_MATCH', 'VERIFIED', 'EXPIRED') AND COUNT(e.id) > 0)
            """;

    public record ChainBreak(UUID entryId, String accountId, String currency, LocalDateTime at,
                             String type, BigDecimal amount, BigDecimal balanceAfter, BigDecimal expected) {}

    public record SwapAnomaly(UUID transactionId, String externalId, String state, long entries) {}

    public record Report(LocalDateTime checkedAt, long entriesChecked, long accountsChecked,
                         long chainBreakCount, List<ChainBreak> chainBreaks,
                         long swapAnomalyCount, List<SwapAnomaly> swapAnomalies) {
        @JsonProperty("ok")
        public boolean ok() { return chainBreakCount == 0 && swapAnomalyCount == 0; }
        @JsonProperty("problems")
        public long problems() { return chainBreakCount + swapAnomalyCount; }
    }

    private final JdbcTemplate jdbc;
    private final MeterRegistry registry;
    private volatile Report last;

    public LedgerIntegrityService(JdbcTemplate jdbc, MeterRegistry registry) {
        this.jdbc = jdbc;
        this.registry = registry;
    }

    @PostConstruct
    void register() {
        Gauge.builder("fastkesh.ledger.integrity.problems", this, s -> s.last == null ? Double.NaN : s.last.problems())
                .description("Ledger chain breaks + malformed atomic swaps found by the last integrity check (NaN = not run yet)")
                .register(registry);
    }

    @Scheduled(initialDelayString = "${app.ledger.integrity.initial-delay-ms:60000}",
               fixedDelayString = "${app.ledger.integrity.interval-ms:900000}")
    public void scheduledCheck() {
        try {
            Report r = check();
            if (!r.ok()) {
                log.error("[LedgerIntegrity] {} chain break(s), {} swap anomaly(ies) — see GET /api/admin/ledger/integrity",
                        r.chainBreakCount(), r.swapAnomalyCount());
            }
        } catch (RuntimeException e) {
            log.warn("[LedgerIntegrity] check failed: {}", e.getMessage());
        }
    }

    public Report check() {
        long entries = count("SELECT COUNT(*) FROM ledger_entries");
        long accounts = count("SELECT COUNT(*) FROM (SELECT DISTINCT account_id, currency FROM ledger_entries) a");
        long breakCount = count("SELECT COUNT(*) FROM (" + CHAIN_BREAKS + ") b");
        long anomalyCount = count("SELECT COUNT(*) FROM (" + SWAP_ANOMALIES + ") s");

        List<ChainBreak> breaks = breakCount == 0 ? List.of() : jdbc.query(CHAIN_BREAKS + " LIMIT " + SAMPLE,
                (rs, i) -> new ChainBreak(rs.getObject("id", UUID.class), rs.getString("account_id"),
                        rs.getString("currency"), rs.getTimestamp("created_at").toLocalDateTime(),
                        rs.getString("entry_type"), rs.getBigDecimal("amount"), rs.getBigDecimal("balance_after"),
                        rs.getBigDecimal("expected")));
        List<SwapAnomaly> anomalies = anomalyCount == 0 ? List.of() : jdbc.query(SWAP_ANOMALIES + " LIMIT " + SAMPLE,
                (rs, i) -> new SwapAnomaly(rs.getObject("id", UUID.class), rs.getString("external_id"),
                        rs.getString("state"), rs.getLong("entries")));

        Report r = new Report(LocalDateTime.now(), entries, accounts, breakCount, breaks, anomalyCount, anomalies);
        last = r;
        return r;
    }

    /** Last completed check, or null before the first run. */
    public Report lastReport() {
        return last;
    }

    /** One-line summary for the ops snapshot. */
    public Map<String, Object> summary() {
        Report r = last;
        if (r == null) return Map.of("status", "PENDING");
        return Map.of("status", r.ok() ? "OK" : "PROBLEMS", "checkedAt", r.checkedAt().toString(),
                "chainBreaks", r.chainBreakCount(), "swapAnomalies", r.swapAnomalyCount(),
                "entriesChecked", r.entriesChecked());
    }

    private long count(String sql) {
        Long n = jdbc.queryForObject(sql, Long.class);
        return n == null ? 0 : n;
    }
}
