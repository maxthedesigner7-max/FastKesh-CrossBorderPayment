package com.fastkesh.controller.admin;

import com.fastkesh.service.AuditService;
import com.fastkesh.service.BankReconciliationService;
import com.fastkesh.service.StatementParsingService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.Map;
import java.util.UUID;

@RestController("adminReconciliationController")
@RequestMapping("/api/admin/reconciliation")
public class ReconciliationController {

    private final BankReconciliationService reconService;
    private final StatementParsingService parsingService;
    private final AuditService auditService;

    public ReconciliationController(BankReconciliationService reconService,
                                     StatementParsingService parsingService,
                                     AuditService auditService) {
        this.reconService = reconService;
        this.parsingService = parsingService;
        this.auditService = auditService;
    }

    private String currentAdmin() {
        var auth = SecurityContextHolder.getContext().getAuthentication();
        return auth != null ? auth.getName() : "unknown";
    }

    @PostMapping("/upload")
    public ResponseEntity<?> uploadStatement(@RequestParam("file") MultipartFile file) {
        try {
            var records = parsingService.parseCsv(file);
            var result = reconService.processBatch(records);
            return ResponseEntity.ok(Map.of(
                "message", "Bank statement processed successfully",
                "matchedCount", result.matched(),
                "unmatchedCount", result.unmatched()
            ));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", "Failed to process bank statement: " + e.getMessage()));
        }
    }

    @GetMapping("/pending")
    public ResponseEntity<?> getPendingReview() {
        return ResponseEntity.ok(reconService.getPendingReview());
    }

    /** Manually attribute an unmatched bank deposit to an agent and credit their float. */
    @PostMapping("/{depositId}/assign")
    public ResponseEntity<?> assign(@PathVariable UUID depositId, @RequestBody Map<String, String> body) {
        UUID agentId = UUID.fromString(body.get("agentId"));
        var saved = reconService.assignDeposit(depositId, agentId, currentAdmin());
        auditService.log("RECONCILE_ASSIGN", "BANK_DEPOSIT", depositId.toString(),
                "Assigned to agent " + agentId + " (" + saved.getAmount() + " " + saved.getCurrency() + ")");
        return ResponseEntity.ok(saved);
    }

    /** Drop a bank line that is not an agent float top-up. */
    @PostMapping("/{depositId}/dismiss")
    public ResponseEntity<?> dismiss(@PathVariable UUID depositId, @RequestBody(required = false) Map<String, String> body) {
        String reason = body != null ? body.getOrDefault("reason", "") : "";
        reconService.dismissDeposit(depositId, currentAdmin());
        auditService.log("RECONCILE_DISMISS", "BANK_DEPOSIT", depositId.toString(), reason);
        return ResponseEntity.ok(Map.of("dismissed", true));
    }
}
