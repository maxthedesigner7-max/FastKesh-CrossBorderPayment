package com.fastkesh.controller.admin;

import com.fastkesh.dto.response.CustomerView;
import com.fastkesh.dto.response.PageResponse;
import com.fastkesh.service.CustomerDirectoryService;
import com.fastkesh.util.Paging;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.web.bind.annotation.*;

/**
 * AdminCustomerController — a derived directory of payout recipients.
 * The platform has no standalone customer entity for inbound payments, so this
 * aggregates the distinct destinations of merchant withdrawals (payouts).
 */
@RestController
@RequestMapping("/api/admin/customers")
@RequiredArgsConstructor
public class AdminCustomerController {

    private final CustomerDirectoryService directory;

    /** Payout recipients across all merchants, grouped and paged in SQL. {@code q}: name or account number. */
    @GetMapping
    public PageResponse<CustomerView> list(@RequestParam(required = false) Integer page,
                                           @RequestParam(required = false) Integer size,
                                           @RequestParam(required = false) String q) {
        return directory.page(null, null, q, Paging.of(page, size, Sort.unsorted()));
    }
}
