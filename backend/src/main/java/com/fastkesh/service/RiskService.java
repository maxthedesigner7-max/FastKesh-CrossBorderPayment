package com.fastkesh.service;

import com.fastkesh.entity.RiskAlert;
import com.fastkesh.entity.Transaction;
import com.fastkesh.repository.RiskAlertRepository;
import com.fastkesh.repository.TransactionRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Service
public class RiskService {

    private static final Logger log = LoggerFactory.getLogger(RiskService.class);

    private final RiskAlertRepository riskRepo;
    private final TransactionRepository txnRepo;
    private final NotificationService notificationService;

    @Value("${app.risk.large-amount-threshold:2000}")
    private BigDecimal largeAmountThreshold;

    @Value("${app.risk.velocity-window-minutes:10}")
    private long velocityWindowMinutes;

    @Value("${app.risk.velocity-max-txns:3}")
    private long velocityMaxTxns;

    @Value("${app.risk.corridor-window-hours:1}")
    private long corridorWindowHours;

    @Value("${app.risk.corridor-max-txns:10}")
    private long corridorMaxTxns;

    public RiskService(RiskAlertRepository riskRepo, TransactionRepository txnRepo, NotificationService notificationService) {
        this.riskRepo = riskRepo;
        this.txnRepo = txnRepo;
        this.notificationService = notificationService;
    }

    public void analyzeTransaction(Transaction txn) {
        log.info("[RiskService] Analyzing txn: {}", txn.getId());

        List<String> reasons = new ArrayList<>();
        int score = 0;

        // Rule 1: Large Amount
        if (txn.getUsdAmount() != null && txn.getUsdAmount().compareTo(largeAmountThreshold) > 0) {
            reasons.add("LARGE_AMOUNT: Transaction exceeds $" + largeAmountThreshold + " threshold");
            score += 50;
        }

        // Rule 2: Velocity (Merchant) — uses indexed DB count, no full table scan
        LocalDateTime velocityStart = LocalDateTime.now().minusMinutes(velocityWindowMinutes);
        long recentTxns = txnRepo.countByMerchantIdAndCreatedAtAfter(txn.getMerchantId(), velocityStart);
        if (recentTxns > velocityMaxTxns) {
            reasons.add("HIGH_VELOCITY: Merchant has submitted " + recentTxns + " txns in last " + velocityWindowMinutes + " mins");
            score += 40;
        }

        // Rule 3: Frequent Corridor — uses indexed DB count, no full table scan
        LocalDateTime corridorStart = LocalDateTime.now().minusHours(corridorWindowHours);
        long corridorCount = txnRepo.countByTargetCurrencyAndCreatedAtAfter(txn.getTargetCurrency(), corridorStart);
        if (corridorCount > corridorMaxTxns) {
            reasons.add("CORRIDOR_SPIKE: High volume detected for " + txn.getTargetCurrency());
            score += 20;
        }

        if (score > 0) {
            RiskAlert alert = new RiskAlert();
            alert.setTransactionId(txn.getId());
            alert.setRiskScore(score);
            alert.setReasons(String.join(", ", reasons));
            alert.setStatus(score >= 80 ? RiskAlert.RiskStatus.OPEN : RiskAlert.RiskStatus.DISMISSED); // Automatically dismiss low risk
            riskRepo.save(alert);
            log.warn("🚨 [RiskService] ALERT GENERATED: score={} reasons={}", score, alert.getReasons());

            if (score >= 80) {
                notificationService.broadcast(
                    "Critical Risk Alert",
                    "A high-risk transaction was detected. Score: " + score,
                    com.fastkesh.entity.Notification.NotificationType.RISK
                );
            }
        }
    }

    public List<RiskAlert> getOpenAlerts() {
        return riskRepo.findByStatus(RiskAlert.RiskStatus.OPEN);
    }
}
