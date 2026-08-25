package com.fastkesh.service;

import com.fastkesh.entity.*;
import com.fastkesh.repository.DisputeRepository;
import com.fastkesh.repository.TransactionRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

@SuppressWarnings("all")
@Service
public class DisputeService {

    private final DisputeRepository disputeRepo;
    private final TransactionRepository txnRepo;
    private final LedgerService ledgerService;
    private final AuditService auditService;

    public DisputeService(DisputeRepository disputeRepo, 
                          TransactionRepository txnRepo, 
                          LedgerService ledgerService,
                          AuditService auditService) {
        this.disputeRepo = disputeRepo;
        this.txnRepo = txnRepo;
        this.ledgerService = ledgerService;
        this.auditService = auditService;
    }

    @Transactional
    public Dispute createDispute(UUID transactionId, String reason, Merchant merchant) {
        Transaction txn = txnRepo.findById(transactionId).orElseThrow();
        
        Dispute dispute = new Dispute();
        dispute.setTransactionId(txn.getId());
        dispute.setTransactionExternalId(txn.getExternalId());
        dispute.setMerchantId(merchant.getId());
        dispute.setMerchantName(merchant.getBusinessName());
        dispute.setReason(reason);
        dispute.setStatus(DisputeStatus.PENDING);
        
        return disputeRepo.save(dispute);
    }

    @Transactional
    public Dispute resolveDispute(UUID disputeId, DisputeStatus newStatus, String notes) {
        Dispute dispute = disputeRepo.findById(disputeId).orElseThrow();
        
        if (dispute.getStatus() == DisputeStatus.RESOLVED || dispute.getStatus() == DisputeStatus.REFUNDED) {
            throw new IllegalStateException("Dispute already resolved");
        }

        dispute.setStatus(newStatus);
        dispute.setAdminNotes(notes);
        dispute.setResolvedAt(LocalDateTime.now());

        if (newStatus == DisputeStatus.REFUNDED) {
            handleRefund(dispute);
            auditService.log(AuditAction.REFUND_ISSUED, "Refunded txn " + dispute.getTransactionExternalId() + " due to dispute " + dispute.getId());
        }

        return disputeRepo.save(dispute);
    }

    private void handleRefund(Dispute dispute) {
        Transaction txn = txnRepo.findById(dispute.getTransactionId()).orElseThrow();
        
        // REVERSE THE SWAP
        // 1. DEBIT Merchant (Take back USD payout)
        BigDecimal spread = txn.getSpread() != null ? txn.getSpread() : BigDecimal.ZERO;
        BigDecimal merchantPayout = txn.getUsdAmount().subtract(spread);
        
        ledgerService.postManualEntry(
            txn.getMerchantId().toString(),
            "USD",
            merchantPayout,
            LedgerEntryType.DEBIT,
            AccountType.MERCHANT,
            "Refund for disputed txn " + txn.getExternalId()
        );

        // 2. CREDIT Agent (Give back USD float)
        ledgerService.postManualEntry(
            txn.getAssignedAgentId().toString(),
            "USD",
            txn.getUsdAmount(),
            LedgerEntryType.CREDIT,
            AccountType.AGENT,
            "Reinstated float for refunded txn " + txn.getExternalId()
        );

        // 3. DEBIT Agent (Take back commission)
        if (spread.compareTo(BigDecimal.ZERO) > 0) {
            BigDecimal agentCut = spread.multiply(new BigDecimal("0.25"));
            ledgerService.postManualEntry(
                txn.getAssignedAgentId().toString(),
                "USD",
                agentCut,
                LedgerEntryType.DEBIT,
                AccountType.AGENT,
                "Clawed back commission for refunded txn " + txn.getExternalId()
            );
            
            // 4. DEBIT Platform (Take back fee)
            BigDecimal platformCut = spread.subtract(agentCut);
            ledgerService.postManualEntry(
                "PLATFORM",
                "USD",
                platformCut,
                LedgerEntryType.DEBIT,
                AccountType.PLATFORM,
                "Clawed back platform fee for refunded txn " + txn.getExternalId()
            );
        }

        txn.setState(TransactionState.REFUNDED);
        txnRepo.save(txn);
    }
}
