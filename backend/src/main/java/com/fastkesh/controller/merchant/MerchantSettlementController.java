package com.fastkesh.controller.merchant;

import com.fastkesh.dto.response.PayoutView;
import com.fastkesh.entity.Merchant;
import com.fastkesh.entity.MerchantSettlementConfig;
import com.fastkesh.entity.PayoutRequest;
import com.fastkesh.repository.MerchantRepository;
import com.fastkesh.repository.MerchantSettlementConfigRepository;
import com.fastkesh.service.LedgerService;
import com.fastkesh.service.PayoutService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * Merchant-portal (JWT) view of crypto settlement — the same feature as
 * {@code /api/v1/settlements} but resolved from the logged-in user rather than
 * an API key.
 */
@RestController
@RequestMapping("/api/merchant")
@RequiredArgsConstructor
public class MerchantSettlementController {

    private final PayoutService payoutService;
    private final LedgerService ledgerService;
    private final MerchantSettlementConfigRepository configRepo;
    private final MerchantRepository merchantRepo;

    private Merchant me() {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        return merchantRepo.findByContactEmailIgnoreCase(email)
                .orElseThrow(() -> new AccessDeniedException("No merchant profile for " + email));
    }

    @GetMapping("/settlement-balance")
    public Map<String, Object> balance() {
        Merchant m = me();
        BigDecimal available = ledgerService.getCurrentBalance(m.getId().toString(), "USD");
        BigDecimal reserved = payoutService.reserved(m.getId());
        MerchantSettlementConfig cfg = configRepo.findById(m.getId()).orElse(null);
        return Map.of(
                "currency", "USD",
                "available", available,
                "reserved", reserved,
                "withdrawable", available.max(BigDecimal.ZERO),
                // "manual" = the platform sends the USDT by hand after approval
                "mode", payoutService.isManualSettlement() ? "manual" : "auto",
                "settlement", cfg == null ? Map.of("currency", "USDT", "network", "TRON", "address", "", "minUsd", 10)
                        : Map.of(
                        "currency", cfg.getSettlementCurrency(),
                        "network", cfg.getNetwork(),
                        "address", cfg.getPayoutAddress() == null ? "" : cfg.getPayoutAddress(),
                        "minUsd", cfg.getMinPayoutUsd()));
    }

    @GetMapping("/crypto-settlements")
    public List<PayoutView> list() {
        return payoutService.forMerchant(me().getId()).stream().map(PayoutView::of).toList();
    }

    public record Req(BigDecimal amount, String address, String idempotencyKey) {}

    @PostMapping("/crypto-settlements")
    public PayoutView create(@RequestBody Req req) {
        PayoutRequest pr = payoutService.request(me().getId(), req.amount(), req.address(), req.idempotencyKey());
        return PayoutView.of(pr);
    }

    @PutMapping("/crypto-settlements/config")
    public Map<String, Object> config(@RequestBody Map<String, Object> body) {
        UUID id = me().getId();
        MerchantSettlementConfig cfg = configRepo.findById(id).orElseGet(() -> {
            MerchantSettlementConfig c = new MerchantSettlementConfig();
            c.setMerchantId(id);
            return c;
        });
        if (body.get("address") != null) cfg.setPayoutAddress(String.valueOf(body.get("address")).trim());
        if (body.get("minUsd") != null) cfg.setMinPayoutUsd(new BigDecimal(String.valueOf(body.get("minUsd"))));
        configRepo.save(cfg);
        return Map.of("address", cfg.getPayoutAddress() == null ? "" : cfg.getPayoutAddress(),
                "minUsd", cfg.getMinPayoutUsd(), "network", cfg.getNetwork(), "currency", cfg.getSettlementCurrency());
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public org.springframework.http.ResponseEntity<?> bad(IllegalArgumentException e) {
        return org.springframework.http.ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
    }
}
