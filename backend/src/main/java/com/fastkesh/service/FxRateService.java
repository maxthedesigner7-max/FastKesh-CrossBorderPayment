package com.fastkesh.service;

import com.fastkesh.entity.AuditAction;
import com.fastkesh.entity.FxRate;
import com.fastkesh.repository.FxRateRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.UUID;

/**
 * FxRateService — Dynamic currency pricing.
 *
 * Effective Rate = base_rate + spread
 * Local Amount   = USD Amount × Effective Rate
 */
@SuppressWarnings("all")
@Service
public class FxRateService {

    private static final Logger log = LoggerFactory.getLogger(FxRateService.class);

    private final FxRateRepository fxRateRepo;
    private final AuditService auditService;

    public FxRateService(FxRateRepository fxRateRepo, AuditService auditService) {
        this.fxRateRepo = fxRateRepo;
        this.auditService = auditService;
    }

    /**
     * Calculate local amount for a given USD amount and target currency.
     * Uses base_rate only (spread is the platform's margin).
     */
    public BigDecimal calculateLocalAmount(BigDecimal usdAmount, String currency) {
        FxRate rate = getActiveRate(currency);
        BigDecimal localAmount = usdAmount.multiply(rate.getEffectiveRate())
                .setScale(2, RoundingMode.HALF_UP);
        log.debug("💱 [FX] {} USD × {} = {} {}", usdAmount, rate.getEffectiveRate(), localAmount, currency);
        return localAmount;
    }

    /**
     * Convert local currency amount to USD equivalent.
     * USD Amount = Local Amount / Effective Rate
     */
    public BigDecimal convertToUsd(BigDecimal localAmount, String currency) {
        FxRate rate = getActiveRate(currency);
        if (rate.getEffectiveRate().compareTo(BigDecimal.ZERO) == 0) return BigDecimal.ZERO;
        
        return localAmount.divide(rate.getEffectiveRate(), 6, RoundingMode.HALF_UP);
    }

    /**
     * Get the spread (platform profit) for a currency.
     * Returns as a USD dollar amount per 1 USD transacted.
     */
    public BigDecimal getSpreadUsd(BigDecimal usdAmount, String currency) {
        FxRate rate = getActiveRate(currency);
        // Profit = USD Amount * (spread_percentage / 100)
        return usdAmount.multiply(
            rate.getSpread().divide(BigDecimal.valueOf(100), 10, RoundingMode.HALF_UP)
        ).setScale(4, RoundingMode.HALF_UP);
    }

    public FxRate getActiveRate(String currency) {
        return fxRateRepo.findByCurrencyAndIsActiveTrue(currency)
                .orElseThrow(() -> new IllegalArgumentException("No active FX rate for currency: " + currency));
    }

    public List<FxRate> getAllActiveRates() {
        return fxRateRepo.findByIsActiveTrue();
    }

    @Transactional
    public FxRate upsertRate(String currency, BigDecimal baseRate, BigDecimal spread, String updatedBy) {
        FxRate rate = fxRateRepo.findByCurrencyAndIsActiveTrue(currency)
                .orElseGet(FxRate::new);

        rate.setCurrency(currency.toUpperCase());
        rate.setBaseRate(baseRate);
        rate.setSpread(spread);
        rate.setActive(true);
        rate.setUpdatedBy(updatedBy);

        FxRate saved = fxRateRepo.save(rate);
        log.info("✅ [FX] Rate updated: {} base={} spread={} by={}", currency, baseRate, spread, updatedBy);

        auditService.log(AuditAction.FX_RATE_UPDATE, "FX", saved.getId().toString(), 
                String.format("Updated %s rate: base=%s, spread=%s", currency, baseRate, spread));

        return saved;
    }

    @Transactional
    public void deactivateRate(UUID rateId) {
        fxRateRepo.findById(rateId).ifPresent(rate -> {
            rate.setActive(false);
            fxRateRepo.save(rate);
            log.info("🔕 [FX] Rate deactivated: {}", rate.getCurrency());
        });
    }
}
