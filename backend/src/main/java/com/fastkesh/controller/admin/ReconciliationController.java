package com.fastkesh.controller.admin;

import com.fastkesh.service.BankReconciliationService;
import com.fastkesh.service.StatementParsingService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.Map;

@RestController("adminReconciliationController")
@RequestMapping("/api/admin/reconciliation")
public class ReconciliationController {

    private final BankReconciliationService reconService;
    private final StatementParsingService parsingService;

    public ReconciliationController(BankReconciliationService reconService, 
                                     StatementParsingService parsingService) {
        this.reconService = reconService;
        this.parsingService = parsingService;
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
}
