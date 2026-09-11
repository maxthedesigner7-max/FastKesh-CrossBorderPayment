package com.fastkesh.util;

import java.math.BigDecimal;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

/** Shapes GROUP BY rows into the {@code summary} block of a paged admin list. */
public final class Summaries {

    private Summaries() {}

    /** Rows of {@code [key, count]} → {@code {key: count}} (enum keys by name) + {@code total}. */
    public static Map<String, Object> counts(List<Object[]> rows) {
        Map<String, Long> by = new TreeMap<>();
        long total = 0;
        for (Object[] r : rows) {
            long n = ((Number) r[1]).longValue();
            by.merge(String.valueOf(r[0]), n, Long::sum);
            total += n;
        }
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("total", total);
        out.put("byStatus", by);
        return out;
    }

    /**
     * Rows of {@code [status, currency, count, sum]} →
     * {@code {total, byStatus: {STATUS: {count, amounts: {CCY: sum}}}}}.
     */
    public static Map<String, Object> countsAndAmounts(List<Object[]> rows) {
        Map<String, Map<String, Object>> by = new TreeMap<>();
        long total = 0;
        for (Object[] r : rows) {
            String status = String.valueOf(r[0]);
            String ccy = r[1] == null ? "?" : String.valueOf(r[1]);
            long n = ((Number) r[2]).longValue();
            BigDecimal sum = r[3] == null ? BigDecimal.ZERO : new BigDecimal(r[3].toString());
            total += n;
            Map<String, Object> s = by.computeIfAbsent(status, k -> {
                Map<String, Object> m = new LinkedHashMap<>();
                m.put("count", 0L);
                m.put("amounts", new TreeMap<String, BigDecimal>());
                return m;
            });
            s.put("count", (Long) s.get("count") + n);
            @SuppressWarnings("unchecked")
            Map<String, BigDecimal> amounts = (Map<String, BigDecimal>) s.get("amounts");
            amounts.merge(ccy, sum, BigDecimal::add);
        }
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("total", total);
        out.put("byStatus", by);
        return out;
    }
}
