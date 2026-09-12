package com.fastkesh.service;

import com.fastkesh.dto.response.CustomerView;
import com.fastkesh.dto.response.PageResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

/**
 * Payout recipients, one row per account number, most recently paid first.
 *
 * <p>Grouped and paged in SQL: the admin sees every recipient, a merchant sees
 * the ones they paid, an agent the ones they delivered to. Previously each
 * caller loaded every matching payout and grouped them in memory.
 */
@Service
@RequiredArgsConstructor
public class CustomerDirectoryService {

    private static final String SELECT = """
            SELECT account_number,
                   (array_agg(account_name ORDER BY created_at DESC))[1] AS name,
                   (array_agg(bank_name    ORDER BY created_at DESC))[1] AS bank,
                   (array_agg(currency     ORDER BY created_at DESC))[1] AS currency,
                   count(*)                 AS payouts,
                   coalesce(sum(amount), 0) AS total,
                   max(created_at)          AS last_seen
              FROM merchant_withdrawals
             WHERE %s
             GROUP BY account_number
             ORDER BY last_seen DESC NULLS LAST, account_number
             LIMIT ? OFFSET ?
            """;

    private final JdbcTemplate jdbc;

    /** @param merchantId / @param agentId scope the directory; null means "no restriction". */
    public PageResponse<CustomerView> page(UUID merchantId, UUID agentId, String q, Pageable pageable) {
        StringBuilder where = new StringBuilder("account_number IS NOT NULL AND account_number <> ''");
        List<Object> args = new ArrayList<>();
        if (merchantId != null) {
            where.append(" AND merchant_id = ?");
            args.add(merchantId);
        }
        if (agentId != null) {
            where.append(" AND assigned_agent_id = ?");
            args.add(agentId);
        }
        if (q != null && !q.isBlank()) {
            String like = "%" + q.trim().toLowerCase(Locale.ROOT)
                    .replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%";
            where.append(" AND (lower(account_name) LIKE ? OR lower(account_number) LIKE ?)");
            args.add(like);
            args.add(like);
        }

        Long total = jdbc.queryForObject(
                "SELECT count(DISTINCT account_number) FROM merchant_withdrawals WHERE " + where, Long.class, args.toArray());

        List<Object> pageArgs = new ArrayList<>(args);
        pageArgs.add(pageable.getPageSize());
        pageArgs.add(pageable.getOffset());
        List<CustomerView> rows = jdbc.query(SELECT.formatted(where),
                (rs, i) -> new CustomerView(rs.getString("name"), rs.getString("account_number"), rs.getString("bank"),
                        rs.getLong("payouts"), rs.getBigDecimal("total"), rs.getString("currency"),
                        rs.getTimestamp("last_seen") == null ? null : rs.getTimestamp("last_seen").toLocalDateTime()),
                pageArgs.toArray());

        long t = total == null ? 0 : total;
        return new PageResponse<>(rows, pageable.getPageNumber(), pageable.getPageSize(), t,
                (int) Math.ceil((double) t / pageable.getPageSize()), null);
    }
}
