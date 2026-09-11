package com.fastkesh.controller.admin;

import com.fastkesh.dto.response.PageResponse;
import com.fastkesh.entity.AuditAction;
import com.fastkesh.entity.Transaction;
import com.fastkesh.entity.TransactionState;
import com.fastkesh.repository.TransactionRepository;
import com.fastkesh.service.AuditService;
import com.fastkesh.service.TransactionOrchestrator;
import com.fastkesh.util.Paging;
import com.fastkesh.util.Specs;
import org.springframework.data.domain.Sort;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.EnumSet;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;
import java.util.UUID;

@RestController
@RequestMapping("/api/admin/transactions")
public class AdminTransactionController {

    /** Customer is (or may be) paying — money not yet confirmed. */
    private static final Set<TransactionState> PENDING = EnumSet.of(
            TransactionState.ASSIGNED, TransactionState.PENDING_MATCH, TransactionState.VERIFIED);

    private final TransactionRepository txnRepo;
    private final TransactionOrchestrator orchestrator;
    private final AuditService auditService;

    public AdminTransactionController(TransactionRepository txnRepo, TransactionOrchestrator orchestrator,
                                      AuditService auditService) {
        this.txnRepo = txnRepo;
        this.orchestrator = orchestrator;
        this.auditService = auditService;
    }

    /**
     * Newest first. {@code state} filters by lifecycle state; {@code q} searches the
     * external id, provider reference, customer trx id and transaction id. The
     * summary covers every transaction, not just this page.
     */
    @GetMapping
    public PageResponse<Transaction> listTransactions(@RequestParam(required = false) Integer page,
                                                     @RequestParam(required = false) Integer size,
                                                     @RequestParam(required = false) String state,
                                                     @RequestParam(required = false) String q) {
        TransactionState st = Paging.parseEnum(TransactionState.class, state, "state");
        var spec = Specs.<Transaction>all(Specs.eq("state", st),
                Specs.search(q, "externalId", "providerReference", "customerTrxId", "id"));
        return PageResponse.of(
                txnRepo.findAll(spec, Paging.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"))),
                summary());
    }

    private Map<String, Object> summary() {
        long total = 0, completed = 0;
        BigDecimal completedUsd = BigDecimal.ZERO, completedLocal = BigDecimal.ZERO;
        BigDecimal pendingUsd = BigDecimal.ZERO, pendingLocal = BigDecimal.ZERO;
        Map<String, Long> byState = new TreeMap<>();
        for (Object[] r : txnRepo.summarizeByState()) {
            TransactionState s = (TransactionState) r[0];
            long n = ((Number) r[1]).longValue();
            BigDecimal usd = (BigDecimal) r[2];
            BigDecimal local = (BigDecimal) r[3];
            total += n;
            byState.put(s.name(), n);
            if (s == TransactionState.COMPLETED) {
                completed = n;
                completedUsd = usd;
                completedLocal = local;
            } else if (PENDING.contains(s)) {
                pendingUsd = pendingUsd.add(usd);
                pendingLocal = pendingLocal.add(local);
            }
        }
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("total", total);
        out.put("completed", completed);
        out.put("successRate", total == 0 ? BigDecimal.ZERO
                : BigDecimal.valueOf(completed * 100.0 / total).setScale(1, RoundingMode.HALF_UP));
        out.put("completedUsd", completedUsd);
        out.put("completedLocal", completedLocal);
        out.put("pendingUsd", pendingUsd);
        out.put("pendingLocal", pendingLocal);
        out.put("byState", byState);
        return out;
    }

    @PostMapping("/{id}/verify")
    public Transaction verifyManually(@PathVariable UUID id) {
        Transaction result = orchestrator.verifyPayment(id, "ADMIN_MANUAL", "ADMIN_CONSOLE");
        auditService.log(AuditAction.MANUAL_TRANSACTION_VERIFY, "TRANSACTION", id.toString(), "Manually verified payment in Admin Console");
        return result;
    }

    @PostMapping("/{id}/complete")
    public Transaction completeManually(@PathVariable UUID id) {
        // First ensure it's verified (if it wasn't already)
        Transaction txn = txnRepo.findById(id).orElseThrow();
        if (txn.getState() != TransactionState.VERIFIED) {
            orchestrator.verifyPayment(id, "ADMIN_MANUAL_FORCE", "ADMIN_CONSOLE");
        }
        Transaction result = orchestrator.completeTransaction(id);
        auditService.log(AuditAction.MANUAL_TRANSACTION_COMPLETE, "TRANSACTION", id.toString(), "Force-completed transaction (Atomic Swap) via Admin Console");
        return result;
    }
}
