package com.fastkesh.controller.admin;

import com.fastkesh.entity.Transaction;
import com.fastkesh.repository.TransactionRepository;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin/transactions")
public class AdminTransactionController {

    private final TransactionRepository txnRepo;
    private final com.fastkesh.service.TransactionOrchestrator orchestrator;
    private final com.fastkesh.service.AuditService auditService;

    public AdminTransactionController(TransactionRepository txnRepo, 
                                      com.fastkesh.service.TransactionOrchestrator orchestrator,
                                      com.fastkesh.service.AuditService auditService) {
        this.txnRepo = txnRepo;
        this.orchestrator = orchestrator;
        this.auditService = auditService;
    }

    @GetMapping
    public List<Transaction> listTransactions() {
        return txnRepo.findAll();
    }

    @PostMapping("/{id}/verify")
    public Transaction verifyManually(@PathVariable java.util.UUID id) {
        Transaction result = orchestrator.verifyPayment(id, "ADMIN_MANUAL", "ADMIN_CONSOLE");
        auditService.log(com.fastkesh.entity.AuditAction.MANUAL_TRANSACTION_VERIFY, "TRANSACTION", id.toString(), "Manually verified payment in Admin Console");
        return result;
    }

    @PostMapping("/{id}/complete")
    public Transaction completeManually(@PathVariable java.util.UUID id) {
        // First ensure it's verified (if it wasn't already)
        Transaction txn = txnRepo.findById(id).orElseThrow();
        if (txn.getState() != com.fastkesh.entity.TransactionState.VERIFIED) {
            orchestrator.verifyPayment(id, "ADMIN_MANUAL_FORCE", "ADMIN_CONSOLE");
        }
        Transaction result = orchestrator.completeTransaction(id);
        auditService.log(com.fastkesh.entity.AuditAction.MANUAL_TRANSACTION_COMPLETE, "TRANSACTION", id.toString(), "Force-completed transaction (Atomic Swap) via Admin Console");
        return result;
    }
}
