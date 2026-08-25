package com.fastkesh.service;

import com.fastkesh.entity.*;
import com.fastkesh.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.Map;
import java.util.UUID;

@Service
@Slf4j
@RequiredArgsConstructor
public class ApprovalService {

    private final ApprovalRequestRepository approvalRepo;
    private final MerchantRepository merchantRepo;
    private final AgentProfileRepository agentRepo;
    private final MerchantCorridorRateRepository corridorRepo;
    private final InterestRateHistoryRepository historyRepo;
    private final AuditService auditService;

    @Transactional
    public ApprovalRequest propose(String requesterEmail, String actionType, UUID entityId, Map<String, Object> newData) {
        log.info("📝 [Approval] New request proposed by {}: {} for {}", requesterEmail, actionType, entityId);
        
        ApprovalRequest request = ApprovalRequest.builder()
                .requestedBy(requesterEmail)
                .actionType(actionType)
                .entityId(entityId)
                .newData(newData)
                .status(ApprovalRequest.ApprovalStatus.PENDING)
                .build();
        
        return approvalRepo.save(request);
    }

    @Transactional
    public void approve(UUID requestId, String approverEmail) {
        ApprovalRequest request = approvalRepo.findById(requestId)
                .orElseThrow(() -> new RuntimeException("Request not found"));

        if (request.getStatus() != ApprovalRequest.ApprovalStatus.PENDING) {
            throw new IllegalStateException("Request is already processed: " + request.getStatus());
        }

        if (request.getRequestedBy().equals(approverEmail)) {
            throw new IllegalStateException("Maker cannot be the Checker! (Same-user approval forbidden)");
        }

        log.info("✅ [Approval] Approved by {}: {} for {}", approverEmail, request.getActionType(), request.getEntityId());

        applyChange(request, approverEmail);

        request.setStatus(ApprovalRequest.ApprovalStatus.APPROVED);
        request.setApprovedBy(approverEmail);
        approvalRepo.save(request);

        auditService.log("APPROVE_CHANGE", "ADMIN", request.getId().toString(), 
                "Approved " + request.getActionType() + " for " + request.getEntityId());
    }

    @Transactional
    public void reject(UUID requestId, String rejecterEmail, String reason) {
        ApprovalRequest request = approvalRepo.findById(requestId)
                .orElseThrow(() -> new RuntimeException("Request not found"));

        request.setStatus(ApprovalRequest.ApprovalStatus.REJECTED);
        request.setApprovedBy(rejecterEmail);
        request.setRejectionReason(reason);
        approvalRepo.save(request);

        log.warn("❌ [Approval] Rejected by {}: {}", rejecterEmail, reason);
        auditService.log("REJECT_CHANGE", "ADMIN", request.getId().toString(), "Reason: " + reason);
    }

    private void applyChange(ApprovalRequest request, String adminEmail) {
        Map<String, Object> data = request.getNewData();
        UUID id = request.getEntityId();

        switch (request.getActionType()) {
            case "UPDATE_MERCHANT_RATE":
                Merchant merchant = merchantRepo.findById(id).orElseThrow();
                if (data.containsKey("commissionRate")) {
                    BigDecimal newVal = new BigDecimal(data.get("commissionRate").toString());
                    saveHistory("MERCHANT", id, "commission_rate", merchant.getCommissionRate(), newVal, adminEmail);
                    merchant.setCommissionRate(newVal);
                }
                if (data.containsKey("payoutFeeRate")) {
                    BigDecimal newVal = new BigDecimal(data.get("payoutFeeRate").toString());
                    saveHistory("MERCHANT", id, "payout_fee_rate", merchant.getPayoutFeeRate(), newVal, adminEmail);
                    merchant.setPayoutFeeRate(newVal);
                }
                merchantRepo.save(merchant);
                break;

            case "UPDATE_AGENT_RATE":
                AgentProfile agent = agentRepo.findById(id).orElseThrow();
                if (data.containsKey("commissionRate")) {
                    BigDecimal newVal = new BigDecimal(data.get("commissionRate").toString());
                    saveHistory("AGENT", id, "commission_rate", agent.getCommissionRate(), newVal, adminEmail);
                    agent.setCommissionRate(newVal);
                }
                agentRepo.save(agent);
                break;

            case "UPDATE_CORRIDOR_RATE":
                String currency = data.get("targetCurrency").toString();
                var rate = corridorRepo.findByMerchantIdAndTargetCurrency(id, currency)
                        .orElse(new MerchantCorridorRate());
                
                BigDecimal oldComm = rate.getCommissionRate();
                BigDecimal newComm = new BigDecimal(data.get("commissionRate").toString());

                rate.setMerchantId(id);
                rate.setTargetCurrency(currency);
                rate.setCommissionRate(newComm);
                if (data.containsKey("payoutFeeRate")) {
                    rate.setPayoutFeeRate(new BigDecimal(data.get("payoutFeeRate").toString()));
                }
                corridorRepo.save(rate);
                saveHistory("MERCHANT_CORRIDOR", id, "corridor_commission_" + currency, oldComm, newComm, adminEmail);
                break;
        }
    }

    private void saveHistory(String type, UUID entityId, String field, BigDecimal oldVal, BigDecimal newVal, String adminEmail) {
        if (oldVal != null && newVal != null && oldVal.compareTo(newVal) == 0) return;
        InterestRateHistory history = InterestRateHistory.builder()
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
