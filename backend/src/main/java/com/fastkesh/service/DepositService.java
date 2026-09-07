package com.fastkesh.service;

import com.fastkesh.entity.Deposit;
import com.fastkesh.entity.Notification;
import com.fastkesh.entity.TransactionState;
import com.fastkesh.repository.DepositRepository;
import com.fastkesh.repository.MerchantRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.UUID;

@Service
public class DepositService {

    private static final Logger log = LoggerFactory.getLogger(DepositService.class);
    private final DepositRepository depositRepo;
    private final LedgerService ledgerService;
    private final FxRateService fxRateService;
    private final MerchantRepository merchantRepo;
    private final NotificationService notificationService;

    private static final BigDecimal DEFAULT_FEE_RATE = new BigDecimal("5.50");

    public DepositService(DepositRepository depositRepo, LedgerService ledgerService, FxRateService fxRateService,
                          MerchantRepository merchantRepo, NotificationService notificationService) {
        this.depositRepo = depositRepo;
        this.ledgerService = ledgerService;
        this.fxRateService = fxRateService;
        this.merchantRepo = merchantRepo;
        this.notificationService = notificationService;
    }

    @Transactional
    public Deposit initiateDeposit(String externalId, UUID merchantId, String merchantName, 
                                   BigDecimal amount, String currency, String customerNumber, String paymentMethod) {
        
        log.info("[DepositService] Initiating collection — extId={} merchant={} amount={} {}", 
                externalId, merchantName, amount, currency);

        return depositRepo.findByExternalId(externalId).orElseGet(() -> {
            BigDecimal feeAmount = amount.multiply(DEFAULT_FEE_RATE)
                    .divide(new BigDecimal("100"), 6, RoundingMode.HALF_UP);

            Deposit deposit = new Deposit();
            deposit.setExternalId(externalId);
            deposit.setMerchantId(merchantId);
            deposit.setMerchantName(merchantName);
            deposit.setAmount(amount);
            deposit.setFeeRate(DEFAULT_FEE_RATE);
            deposit.setFeeAmount(feeAmount);
            deposit.setCurrency(currency);
            deposit.setCustomerNumber(customerNumber);
            deposit.setPaymentMethod(paymentMethod);
            deposit.setStatus(TransactionState.INIT);

            return depositRepo.save(deposit);
        });
    }

    @Transactional
    public Deposit confirmDeposit(UUID depositId, String bankTransactionId) {
        java.util.UUID id = java.util.Objects.requireNonNull(depositId);
        Deposit deposit = depositRepo.findById(id)
                .orElseThrow(() -> new RuntimeException("Deposit not found: " + depositId));

        if (deposit.getStatus() == TransactionState.COMPLETED) {
            return deposit;
        }

        log.info("[DepositService] Confirming collection — depositId={} bankRef={}", depositId, bankTransactionId);

        deposit.setBankTransactionId(bankTransactionId);
        deposit.setStatus(TransactionState.COMPLETED);
        Deposit saved = depositRepo.save(deposit);

        // [Settlement Logic] 
        // 1. Calculate net local amount after fees
        BigDecimal netLocal = saved.getAmount().subtract(saved.getFeeAmount() != null ? saved.getFeeAmount() : BigDecimal.ZERO);
        
        // 2. Convert to USD using live FX Rate
        BigDecimal usdCredit = fxRateService.convertToUsd(netLocal, saved.getCurrency());
        
        // 3. Post to Merchant Ledger
        ledgerService.postManualEntry(
            saved.getMerchantId().toString(), 
            "USD", 
            usdCredit, 
            com.fastkesh.entity.LedgerEntryType.CREDIT, 
            com.fastkesh.entity.AccountType.MERCHANT, 
            "Collection Settlement: " + saved.getExternalId()
        );

        log.info("[Settlement] Credited Merchant Ledger: +{} USD (converted from {} {})",
                usdCredit, netLocal, saved.getCurrency());

        try {
            merchantRepo.findById(saved.getMerchantId()).ifPresent(m ->
                    notificationService.safeSend(m.getContactEmail(), "Payment received",
                            "A customer payment of " + saved.getCurrency() + " " + saved.getAmount()
                                    + " cleared — " + usdCredit.setScale(2, RoundingMode.HALF_UP)
                                    + " USD added to your balance.",
                            Notification.NotificationType.SUCCESS));
        } catch (RuntimeException e) {
            log.warn("[DepositService] merchant notify failed for {}: {}", saved.getExternalId(), e.getMessage());
        }

        return saved;
    }
}
