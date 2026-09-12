package com.fastkesh.controller.admin;

import org.springframework.data.domain.Sort;
import com.fastkesh.util.Specs;
import com.fastkesh.util.Paging;
import com.fastkesh.dto.response.PageResponse;
import com.fastkesh.entity.AgentProfile;
import com.fastkesh.entity.Merchant;
import com.fastkesh.repository.AgentProfileRepository;
import com.fastkesh.repository.MerchantRepository;
import com.fastkesh.service.AuditService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/admin/interest")
@RequiredArgsConstructor
@PreAuthorize("hasRole('SUPER_ADMIN')")
public class AdminInterestController {

    private final MerchantRepository merchantRepo;
    private final AgentProfileRepository agentRepo;
    private final com.fastkesh.repository.InterestRateHistoryRepository historyRepo;
    private final com.fastkesh.repository.MerchantCorridorRateRepository corridorRateRepo;
    private final com.fastkesh.repository.ApprovalRequestRepository approvalRepo;
    private final com.fastkesh.service.ApprovalService approvalService;
    private final AuditService auditService;

    /** Merchant commission / payout-fee rates, by name. {@code q}: business name or contact email. */
    @GetMapping("/merchants")
    public PageResponse<Map<String, Object>> listMerchantRates(@RequestParam(required = false) Integer page,
                                                               @RequestParam(required = false) Integer size,
                                                               @RequestParam(required = false) String q) {
        var spec = Specs.<com.fastkesh.entity.Merchant>search(q, "businessName", "contactEmail");
        return PageResponse.of(merchantRepo.findAll(spec, Paging.of(page, size, Sort.by("businessName"))), m -> {
            Map<String, Object> map = new HashMap<>();
            map.put("id", m.getId());
            map.put("businessName", m.getBusinessName());
            map.put("commissionRate", m.getCommissionRate());
            map.put("payoutFeeRate", m.getPayoutFeeRate());
            return map;
        }, null);
    }

    @PutMapping("/merchants/{id}")
    public ResponseEntity<?> updateMerchantRates(@PathVariable UUID id, @RequestBody Map<String, Object> body) {
        String adminEmail = org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication().getName();
        
        if (body.containsKey("commissionRate")) validateRate(new BigDecimal(body.get("commissionRate").toString()), "Commission Rate");
        if (body.containsKey("payoutFeeRate")) validateRate(new BigDecimal(body.get("payoutFeeRate").toString()), "Payout Fee Rate");

        var request = approvalService.propose(adminEmail, "UPDATE_MERCHANT_RATE", id, body);
        return ResponseEntity.ok(Map.of("message", "Change proposed for approval", "requestId", request.getId()));
    }

    // ── Corridor-Specific Rates ──────────────────────────────────────────────

    @GetMapping("/merchants/{id}/corridors")
    public ResponseEntity<List<com.fastkesh.entity.MerchantCorridorRate>> listCorridorRates(@PathVariable UUID id) {
        return ResponseEntity.ok(corridorRateRepo.findByMerchantId(id));
    }

    @PostMapping("/merchants/{id}/corridors")
    public ResponseEntity<?> updateCorridorRate(@PathVariable UUID id, @RequestBody Map<String, Object> body) {
        String adminEmail = org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication().getName();
        
        validateRate(new BigDecimal(body.get("commissionRate").toString()), "Corridor Commission Rate");
        if (body.containsKey("payoutFeeRate")) validateRate(new BigDecimal(body.get("payoutFeeRate").toString()), "Corridor Payout Fee");

        var request = approvalService.propose(adminEmail, "UPDATE_CORRIDOR_RATE", id, body);
        return ResponseEntity.ok(Map.of("message", "Corridor rate change proposed", "requestId", request.getId()));
    }

    @DeleteMapping("/corridors/{rateId}")
    @org.springframework.transaction.annotation.Transactional
    public ResponseEntity<?> deleteCorridorRate(@PathVariable UUID rateId) {
        String adminEmail = org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication().getName();
        var rate = corridorRateRepo.findById(rateId).orElseThrow();
        
        // For deletion, we could also use approval, but I'll leave it direct for now or implement as a "proposed deletion"
        // Let's make it direct for simplicity, or add it to ApprovalService if needed.
        saveHistory("MERCHANT_CORRIDOR", rate.getMerchantId(), "corridor_deleted_" + rate.getTargetCurrency(), rate.getCommissionRate(), null, adminEmail);
        corridorRateRepo.delete(rate);
        
        return ResponseEntity.ok(Map.of("message", "Corridor override deleted"));
    }

    // ── Agent Rates ──────────────────────────────────────────────────────────

    /** Agent commission rates, by name. {@code q}: name or email. */
    @GetMapping("/agents")
    public PageResponse<Map<String, Object>> listAgentRates(@RequestParam(required = false) Integer page,
                                                            @RequestParam(required = false) Integer size,
                                                            @RequestParam(required = false) String q) {
        var spec = Specs.<com.fastkesh.entity.AgentProfile>search(q, "fullName", "email");
        return PageResponse.of(agentRepo.findAll(spec, Paging.of(page, size, Sort.by("fullName"))), a -> {
            Map<String, Object> map = new HashMap<>();
            map.put("id", a.getId());
            map.put("fullName", a.getFullName());
            map.put("commissionRate", a.getCommissionRate());
            return map;
        }, null);
    }

    @PutMapping("/agents/{id}")
    public ResponseEntity<?> updateAgentRates(@PathVariable UUID id, @RequestBody Map<String, Object> body) {
        String adminEmail = org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication().getName();
        
        if (body.containsKey("commissionRate")) validateRate(new BigDecimal(body.get("commissionRate").toString()), "Commission Rate");

        var request = approvalService.propose(adminEmail, "UPDATE_AGENT_RATE", id, body);
        return ResponseEntity.ok(Map.of("message", "Agent rate change proposed", "requestId", request.getId()));
    }

    // ── Approval Management ──────────────────────────────────────────────────

    @GetMapping("/approvals")
    public ResponseEntity<List<Map<String, Object>>> listPendingApprovals() {
        var pending = approvalRepo.findByStatus(com.fastkesh.entity.ApprovalRequest.ApprovalStatus.PENDING);
        // Resolve the subject's name here: the rate lists are paged, so the page
        // can no longer look it up in whatever rows it happens to be showing.
        return ResponseEntity.ok(pending.stream().map(r -> {
            Map<String, Object> m = new HashMap<>();
            m.put("id", r.getId());
            m.put("requestedBy", r.getRequestedBy());
            m.put("actionType", r.getActionType());
            m.put("entityId", r.getEntityId());
            m.put("newData", r.getNewData());
            m.put("status", r.getStatus());
            m.put("targetName", targetName(r.getEntityId()));
            return m;
        }).toList());
    }

    /** Merchant or agent display name for an approval's subject. */
    private String targetName(UUID entityId) {
        if (entityId == null) return "—";
        return merchantRepo.findById(entityId).map(com.fastkesh.entity.Merchant::getBusinessName)
                .or(() -> agentRepo.findById(entityId).map(com.fastkesh.entity.AgentProfile::getFullName))
                .orElse(entityId.toString().substring(0, 8));
    }

    @PostMapping("/approvals/{id}/approve")
    public ResponseEntity<?> approveRequest(@PathVariable UUID id) {
        String approverEmail = org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication().getName();
        approvalService.approve(id, approverEmail);
        return ResponseEntity.ok(Map.of("message", "Request approved and applied"));
    }

    @PostMapping("/approvals/{id}/reject")
    public ResponseEntity<?> rejectRequest(@PathVariable UUID id, @RequestBody Map<String, String> body) {
        String rejecterEmail = org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication().getName();
        approvalService.reject(id, rejecterEmail, body.getOrDefault("reason", "No reason provided"));
        return ResponseEntity.ok(Map.of("message", "Request rejected"));
    }

    private void validateRate(BigDecimal rate, String fieldName) {
        if (rate == null) throw new IllegalArgumentException(fieldName + " cannot be null");
        if (rate.compareTo(BigDecimal.ZERO) < 0 || rate.compareTo(new BigDecimal("100")) > 0) {
            throw new IllegalArgumentException(fieldName + " must be between 0 and 100%");
        }
    }

    private void saveHistory(String type, UUID entityId, String field, BigDecimal oldVal, BigDecimal newVal, String adminEmail) {
        if (oldVal != null && newVal != null && oldVal.compareTo(newVal) == 0) return; // No change
        
        com.fastkesh.entity.InterestRateHistory history = com.fastkesh.entity.InterestRateHistory.builder()
                .entityType(type)
                .entityId(entityId)
                .fieldName(field)
                .oldValue(oldVal)
                .newValue(newVal)
                .changedByEmail(adminEmail)
                .build();
        historyRepo.save(history);
    }
}
