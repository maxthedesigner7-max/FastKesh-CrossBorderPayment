package com.fastkesh.controller.admin;

import com.fastkesh.repository.MerchantRepository;
import com.fastkesh.repository.TransactionRepository;
import com.fastkesh.repository.AgentProfileRepository;
import com.fastkesh.repository.AuditLogRepository;
import com.fastkesh.repository.WebhookDeliveryRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/search")
public class AdminSearchController {

    private final TransactionRepository txnRepo;
    private final MerchantRepository merchantRepo;
    private final AgentProfileRepository agentRepo;
    private final AuditLogRepository auditRepo;
    private final WebhookDeliveryRepository webhookRepo;

    public AdminSearchController(TransactionRepository txnRepo, 
                                 MerchantRepository merchantRepo, 
                                 AgentProfileRepository agentRepo,
                                 AuditLogRepository auditRepo,
                                 WebhookDeliveryRepository webhookRepo) {
        this.txnRepo = txnRepo;
        this.merchantRepo = merchantRepo;
        this.agentRepo = agentRepo;
        this.auditRepo = auditRepo;
        this.webhookRepo = webhookRepo;
    }

    @GetMapping
    public ResponseEntity<?> search(@RequestParam String q) {
        if (q == null || q.trim().length() < 2) {
            return ResponseEntity.ok(new ArrayList<>());
        }

        String query = q.trim();
        List<Map<String, Object>> results = new ArrayList<>();

        // 1. Search Merchants
        merchantRepo.findByBusinessNameContainingIgnoreCaseOrContactEmailContainingIgnoreCase(query, query).stream()
                .limit(5)
                .forEach(m -> {
                    Map<String, Object> res = new HashMap<>();
                    res.put("type", "Merchant");
                    res.put("title", m.getBusinessName());
                    res.put("sub", m.getContactEmail());
                    res.put("id", m.getId());
                    res.put("url", "/merchants");
                    results.add(res);
                });

        // 2. Search Agents
        agentRepo.findByFullNameContainingIgnoreCaseOrUniqueReferenceContainingIgnoreCase(query, query).stream()
                .limit(5)
                .forEach(a -> {
                    Map<String, Object> res = new HashMap<>();
                    res.put("type", "Agent");
                    res.put("title", a.getFullName());
                    res.put("sub", a.getUniqueReference());
                    res.put("id", a.getId());
                    res.put("url", "/agents");
                    results.add(res);
                });

        // 3. Search Transactions (by ID or External ID)
        txnRepo.findByExternalIdContainingIgnoreCase(query).stream()
                .limit(5)
                .forEach(t -> {
                    Map<String, Object> res = new HashMap<>();
                    res.put("type", "Transaction");
                    res.put("title", "TXN: " + (t.getExternalId() != null ? t.getExternalId() : t.getId().toString().substring(0, 8)));
                    res.put("sub", t.getUsdAmount() + " USD - " + t.getState());
                    res.put("id", t.getId());
                    res.put("url", "/operations/transactions");
                    results.add(res);
                });

        // 4. Search Audit Logs
        auditRepo.findByPerformerEmailContainingIgnoreCaseOrPerformerNameContainingIgnoreCaseOrDetailsContainingIgnoreCase(query, query, query).stream()
                .limit(5)
                .forEach(l -> {
                    Map<String, Object> res = new HashMap<>();
                    res.put("type", "AuditLog");
                    res.put("title", l.getAction().toString());
                    res.put("sub", l.getPerformerName() + ": " + (l.getDetails().length() > 30 ? l.getDetails().substring(0, 30) + "..." : l.getDetails()));
                    res.put("id", l.getId());
                    res.put("url", "/settings/audit");
                    results.add(res);
                });

        // 5. Search Webhook Deliveries
        webhookRepo.findByUrlContainingIgnoreCaseOrPayloadContainingIgnoreCase(query, query).stream()
                .limit(5)
                .forEach(w -> {
                    Map<String, Object> res = new HashMap<>();
                    res.put("type", "WebhookLog");
                    res.put("title", "Webhook: " + w.getEventType());
                    res.put("sub", w.getUrl());
                    res.put("id", w.getId());
                    res.put("url", "/settings/webhooks");
                    results.add(res);
                });

        return ResponseEntity.ok(results);
    }
}
