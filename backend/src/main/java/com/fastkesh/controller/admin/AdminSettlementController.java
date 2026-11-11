package com.fastkesh.controller.admin;

import com.fastkesh.dto.response.PageResponse;
import com.fastkesh.dto.response.PayoutView;
import com.fastkesh.entity.PayoutStatus;
import com.fastkesh.repository.PayoutRequestRepository;
import com.fastkesh.service.AuditService;
import com.fastkesh.service.PayoutService;
import com.fastkesh.util.Paging;
import com.fastkesh.util.Specs;
import com.fastkesh.util.Summaries;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Sort;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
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

    @Value("${app.crypto.settlement.min-usd:10}")
    private BigDecimal minUsd;

    @Value("${app.crypto.settlement.auto-approve-below-usd:200}")
    private BigDecimal autoApproveBelow;

    @Value("${app.crypto.settlement.auto-approve-daily-usd:200}")
    private BigDecimal autoApproveDaily;

    private static String admin() {
        var a = SecurityContextHolder.getContext().getAuthentication();
        return a != null ? a.getName() : "unknown";
    }

    /** Lets the admin UI show the right controls (auto broadcast vs. manual pay-out). */
    @GetMapping("/mode")
    public Map<String, Object> mode() {
        return Map.of(
                "mode", payoutService.isManualSettlement() ? "manual" : "auto",
                "minUsd", minUsd,
                "autoApproveBelowUsd", autoApproveBelow,
                "autoApproveDailyUsd", autoApproveDaily);
    }

    /**
     * One status is a work queue — oldest first; all statuses is history — newest first.
     * {@code q}: address or transaction hash.
     */
    @GetMapping
    public PageResponse<PayoutView> list(@RequestParam(required = false) String status,
                                         @RequestParam(required = false) Integer page,
                                         @RequestParam(required = false) Integer size,
                                         @RequestParam(required = false) String q) {
        PayoutStatus st = Paging.parseEnum(PayoutStatus.class, status, "status");
        var spec = Specs.<com.fastkesh.entity.PayoutRequest>all(Specs.eq("status", st),
                Specs.search(q, "toAddress", "txHash", "merchantId"));
        Sort sort = st != null ? Sort.by(Sort.Direction.ASC, "createdAt") : Sort.by(Sort.Direction.DESC, "createdAt");
        return PageResponse.of(payoutRepo.findAll(spec, Paging.of(page, size, sort)), PayoutView::of,
                Summaries.counts(payoutRepo.countGroupedByStatus()));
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

    /**
     * Manual settlement: the operator sent USDT from their own wallet and is
     * recording the transaction. Moves the payout to CONFIRMED and notifies the
     * merchant ({@code payout.completed}).
     */
    @PostMapping("/{id}/mark-paid")
    public PayoutView markPaid(@PathVariable UUID id, @RequestBody(required = false) Map<String, String> body) {
        String txHash = body != null ? body.get("txHash") : null;
        var pr = payoutService.markPaid(id, txHash, admin());
        auditService.log("SETTLEMENT_MARKED_PAID", "PayoutRequest", id.toString(),
                pr.getAmountUsd() + " USD -> " + pr.getToAddress() + " tx=" + pr.getTxHash());
        return PayoutView.of(pr);
    }
}
