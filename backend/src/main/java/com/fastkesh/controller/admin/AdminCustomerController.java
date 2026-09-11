package com.fastkesh.controller.admin;

import com.fastkesh.dto.response.CustomerView;
import com.fastkesh.dto.response.PageResponse;
import com.fastkesh.entity.MerchantWithdrawal;
import com.fastkesh.util.Paging;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * AdminCustomerController — a derived directory of payout recipients.
 * The platform has no standalone customer entity for inbound payments, so this
 * aggregates the distinct destinations of merchant withdrawals (payouts).
 */
@RestController
@RequestMapping("/api/admin/customers")
@RequiredArgsConstructor
public class AdminCustomerController {

    private final JdbcTemplate jdbc;

    /**
     * One row per payout recipient (grouped by account number), most recently paid
     * first — grouped and paged in SQL rather than loading every payout. {@code q}:
     * recipient name or account number.
     */
    @GetMapping
    public PageResponse<CustomerView> list(@RequestParam(required = false) Integer page,
                                           @RequestParam(required = false) Integer size,
                                           @RequestParam(required = false) String q) {
        Pageable p = Paging.of(page, size, Sort.unsorted());
        String where = "account_number IS NOT NULL AND account_number <> ''";
        List<Object> args = new ArrayList<>();
        if (q != null && !q.isBlank()) {
            String like = "%" + q.trim().toLowerCase(Locale.ROOT)
                    .replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%";
            where += " AND (lower(account_name) LIKE ? OR lower(account_number) LIKE ?)";
            args.add(like);
            args.add(like);
        }
        Long total = jdbc.queryForObject(
                "SELECT count(DISTINCT account_number) FROM merchant_withdrawals WHERE " + where, Long.class, args.toArray());

        List<Object> pageArgs = new ArrayList<>(args);
        pageArgs.add(p.getPageSize());
        pageArgs.add(p.getOffset());
        List<CustomerView> rows = jdbc.query("""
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
                """.formatted(where),
                (rs, i) -> new CustomerView(rs.getString("name"), rs.getString("account_number"), rs.getString("bank"),
                        rs.getLong("payouts"), rs.getBigDecimal("total"), rs.getString("currency"),
                        rs.getTimestamp("last_seen") == null ? null : rs.getTimestamp("last_seen").toLocalDateTime()),
                pageArgs.toArray());

        long t = total == null ? 0 : total;
        return new PageResponse<>(rows, p.getPageNumber(), p.getPageSize(), t,
                (int) Math.ceil((double) t / p.getPageSize()), null);
    }

    /** Group payout rows into a distinct-recipient directory. Shared by the merchant/agent variants. */
    public static List<CustomerView> aggregate(List<MerchantWithdrawal> rows) {
        Map<String, List<MerchantWithdrawal>> byPhone = rows.stream()
                .filter(w -> w.getAccountNumber() != null && !w.getAccountNumber().isBlank())
                .collect(Collectors.groupingBy(MerchantWithdrawal::getAccountNumber));

        return byPhone.values().stream().map(group -> {
            MerchantWithdrawal latest = group.stream()
                    .max(Comparator.comparing(w -> w.getCreatedAt() == null ? java.time.LocalDateTime.MIN : w.getCreatedAt()))
                    .orElse(group.get(0));
            BigDecimal total = group.stream()
                    .map(w -> w.getAmount() != null ? w.getAmount() : BigDecimal.ZERO)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
            return new CustomerView(
                    latest.getAccountName(),
                    latest.getAccountNumber(),
                    latest.getBankName(),
                    group.size(),
                    total,
                    latest.getCurrency(),
                    latest.getCreatedAt());
        }).sorted(Comparator.comparing(CustomerView::lastSeen, Comparator.nullsLast(Comparator.reverseOrder()))).toList();
    }
}
