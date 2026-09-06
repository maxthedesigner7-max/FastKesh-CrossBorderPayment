package com.fastkesh.controller.publicapi;

import com.fastkesh.dto.response.PayoutView;
import com.fastkesh.entity.MerchantSettlementConfig;
import com.fastkesh.entity.PayoutRequest;
import com.fastkesh.repository.MerchantSettlementConfigRepository;
import com.fastkesh.service.LedgerService;
import com.fastkesh.service.PayoutService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;
import java.util.UUID;

/**
 * Merchant-facing crypto settlement API. Auth: API key (X-Api-Key / Bearer),
 * merchantId is set on the request by ApiKeyAuthFilter.
 *
 * <p>Distinct from {@code /api/v1/payouts} (that pays a merchant's <em>customer</em>
 * in local currency). This withdraws the merchant's own USD balance as USDT.
 */
@RestController
@RequestMapping("/api/v1")
@RequiredArgsConstructor
public class SettlementController {

    private final PayoutService payoutService;
    private final LedgerService ledgerService;
    private final MerchantSettlementConfigRepository configRepo;

    private static UUID merchant(HttpServletRequest r) {
        return UUID.fromString((String) r.getAttribute("merchantId"));
    }

    @GetMapping("/balance")
    public Map<String, Object> balance(HttpServletRequest r) {
        UUID m = merchant(r);
        BigDecimal available = ledgerService.getCurrentBalance(m.toString(), "USD");
        BigDecimal reserved = payoutService.reserved(m);
        MerchantSettlementConfig cfg = configRepo.findById(m).orElse(null);
        return Map.of(
                "currency", "USD",
                "available", available,
                "reserved", reserved,
                "withdrawable", available.max(BigDecimal.ZERO),
                // "manual" = the platform sends the USDT by hand after approval
                "mode", payoutService.isManualSettlement() ? "manual" : "auto",
                "settlement", cfg == null ? Map.of() : Map.of(
                        "currency", cfg.getSettlementCurrency(),
                        "network", cfg.getNetwork(),
                        "address", cfg.getPayoutAddress() == null ? "" : cfg.getPayoutAddress(),
                        "minUsd", cfg.getMinPayoutUsd()));
    }

    public record SettlementRequest(
            @NotNull @DecimalMin("0.01") BigDecimal amount,
            String address,
            String idempotencyKey) {}

    @PostMapping("/settlements")
    public ResponseEntity<?> create(@org.springframework.web.bind.annotation.RequestBody SettlementRequest req,
                                    HttpServletRequest r) {
        PayoutRequest pr = payoutService.request(merchant(r), req.amount(), req.address(), req.idempotencyKey());
        return ResponseEntity.status(HttpStatus.CREATED).body(PayoutView.of(pr));
    }

    @GetMapping("/settlements")
    public List<PayoutView> list(HttpServletRequest r) {
        return payoutService.forMerchant(merchant(r)).stream().map(PayoutView::of).toList();
    }

    @GetMapping("/settlements/{id}")
    public ResponseEntity<?> get(@PathVariable UUID id, HttpServletRequest r) {
        PayoutRequest pr = payoutService.load(id);
        if (!pr.getMerchantId().equals(merchant(r))) return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        return ResponseEntity.ok(PayoutView.of(pr));
    }

    /** Set / update where this merchant's settlements are sent. */
    @PutMapping("/settlements/config")
    public Map<String, Object> config(@org.springframework.web.bind.annotation.RequestBody Map<String, Object> body,
                                      HttpServletRequest r) {
        UUID m = merchant(r);
        MerchantSettlementConfig cfg = configRepo.findById(m).orElseGet(() -> {
            MerchantSettlementConfig c = new MerchantSettlementConfig();
            c.setMerchantId(m);
            return c;
        });
        if (body.get("address") != null) cfg.setPayoutAddress(String.valueOf(body.get("address")).trim());
        if (body.get("minUsd") != null) cfg.setMinPayoutUsd(new BigDecimal(String.valueOf(body.get("minUsd"))));
        if (body.get("autoPayoutEnabled") != null) cfg.setAutoPayoutEnabled(Boolean.parseBoolean(String.valueOf(body.get("autoPayoutEnabled"))));
        configRepo.save(cfg);
        return Map.of(
                "currency", cfg.getSettlementCurrency(),
                "network", cfg.getNetwork(),
                "address", cfg.getPayoutAddress() == null ? "" : cfg.getPayoutAddress(),
                "minUsd", cfg.getMinPayoutUsd(),
                "autoPayoutEnabled", cfg.isAutoPayoutEnabled());
    }

    @ExceptionHandler({IllegalArgumentException.class})
    public ResponseEntity<?> badRequest(IllegalArgumentException e) {
        return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
    }

    @ExceptionHandler({NoSuchElementException.class})
    public ResponseEntity<?> notFound(NoSuchElementException e) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", e.getMessage()));
    }
}
