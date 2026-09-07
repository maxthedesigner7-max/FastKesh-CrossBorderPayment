package com.fastkesh.controller.admin;

import com.fastkesh.dto.response.CustomerView;
import com.fastkesh.entity.MerchantWithdrawal;
import com.fastkesh.repository.MerchantWithdrawalRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.Comparator;
import java.util.List;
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

    private final MerchantWithdrawalRepository withdrawalRepo;

    @GetMapping
    public List<CustomerView> list() {
        return aggregate(withdrawalRepo.findAll());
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
