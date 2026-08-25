package com.fastkesh.controller.admin;

import com.fastkesh.entity.FxRate;
import com.fastkesh.service.FxRateService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/admin/fx-rates")
public class AdminFxController {

    private final FxRateService fxService;

    public AdminFxController(FxRateService fxService) {
        this.fxService = fxService;
    }

    @GetMapping
    public List<FxRate> listFxRates() {
        return fxService.getAllActiveRates();
    }

    @PutMapping("/{currency}")
    public ResponseEntity<?> updateFxRate(@PathVariable String currency,
                                          @RequestBody FxRateUpdateRequest req) {
        FxRate updated = fxService.upsertRate(currency, req.baseRate(), req.spread(), "admin");
        return ResponseEntity.ok(updated);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deactivateFxRate(@PathVariable UUID id) {
        fxService.deactivateRate(id);
        return ResponseEntity.ok(Map.of("message", "Rate deactivated"));
    }

    public record FxRateUpdateRequest(BigDecimal baseRate, BigDecimal spread) {}
}
