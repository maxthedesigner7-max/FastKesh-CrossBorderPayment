package com.fastkesh.controller.internal;

import com.fastkesh.service.BankReconciliationService;
import com.fastkesh.service.BankReconciliationService.DepositRecord;
import com.fastkesh.service.BankReconciliationService.ReconciliationResult;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

/**
 * ReconciliationController — Internal API for bank statement ingestion.
 *
 * Used by the admin or an automated bank feed to process deposits.
 * Each deposit is matched by unique_reference to an agent and auto-credited.
 */
@RestController
@RequestMapping("/api/internal/reconcile")
public class ReconciliationController {

    private final BankReconciliationService reconcileService;

    public ReconciliationController(BankReconciliationService reconcileService) {
        this.reconcileService = reconcileService;
    }

    @PostMapping("/bank-statement")
    public ResponseEntity<?> ingestBankStatement(@RequestBody List<DepositRequest> records) {
        List<DepositRecord> deposits = records.stream()
                .map(r -> new DepositRecord(r.reference(), r.amount(), r.currency(), r.bankTxnId()))
                .toList();

        ReconciliationResult result = reconcileService.processBatch(deposits);

        return ResponseEntity.ok(Map.of(
                "matched", result.matched(),
                "unmatched", result.unmatched(),
                "total", records.size()
        ));
    }

    @GetMapping("/pending-review")
    public ResponseEntity<?> getPendingReview() {
        return ResponseEntity.ok(reconcileService.getPendingReview());
    }

    // ── DTO ───────────────────────────────────────────────────────────────────

    public record DepositRequest(
            String reference,
            BigDecimal amount,
            String currency,
            String bankTxnId
    ) {}
}
