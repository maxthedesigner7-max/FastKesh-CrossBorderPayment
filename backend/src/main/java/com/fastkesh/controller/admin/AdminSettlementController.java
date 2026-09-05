package com.fastkesh.controller.admin;

import com.fastkesh.dto.response.PayoutView;
import com.fastkesh.entity.PayoutStatus;
import com.fastkesh.repository.PayoutRequestRepository;
import com.fastkesh.service.AuditService;
import com.fastkesh.service.PayoutService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * Admin review of crypto settlements. Settlements at or above
 * {@code app.crypto.settlement.auto-approve-below-usd} land here as REQUESTED and
 * wait for an approve/reject; smaller ones are auto-approved and only listed.
 */
@RestController
@RequestMapping("/api/admin/settlements")
@RequiredArgsConstructor
public class AdminSettlementController {

    private final PayoutService payoutService;
    private final PayoutRequestRepository payoutRepo;
    private final AuditService auditService;

    private static String admin() {
        var a = SecurityContextHolder.getContext().getAuthentication();
        return a != null ? a.getName() : "unknown";
    }

    @GetMapping
    public List<PayoutView> list(@RequestParam(required = false) String status) {
        var rows = (status != null && !status.isBlank())
                ? payoutRepo.findByStatusOrderByCreatedAtAsc(PayoutStatus.valueOf(status.toUpperCase()))
                : payoutRepo.findByStatusInOrderByCreatedAtDesc(List.of(PayoutStatus.values()));
        return rows.stream().map(PayoutView::of).toList();
    }

    @PostMapping("/{id}/approve")
    public PayoutView approve(@PathVariable UUID id) {
        var pr = payoutService.approve(id, admin());
        auditService.log("SETTLEMENT_APPROVED", "PayoutRequest", id.toString(),
                pr.getAmountUsd() + " USD -> " + pr.getToAddress());
        return PayoutView.of(pr);
    }

    @PostMapping("/{id}/reject")
    public PayoutView reject(@PathVariable UUID id, @RequestBody(required = false) Map<String, String> body) {
        String reason = body != null ? body.getOrDefault("reason", null) : null;
        var pr = payoutService.reject(id, admin(), reason);
        auditService.log("SETTLEMENT_REJECTED", "PayoutRequest", id.toString(),
                reason != null ? reason : "no reason given");
        return PayoutView.of(pr);
    }
}
