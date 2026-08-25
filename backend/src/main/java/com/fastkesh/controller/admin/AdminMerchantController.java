package com.fastkesh.controller.admin;

import com.fastkesh.entity.Merchant;
import com.fastkesh.entity.MerchantStatus;
import com.fastkesh.repository.MerchantRepository;
import com.fastkesh.service.MerchantService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * AdminMerchantController
 * 
 * Internal management endpoints for Merchant profiles and approvals.
 */
@SuppressWarnings("all")
@RestController
@RequestMapping("/api/admin/merchants")
public class AdminMerchantController {

    private final MerchantRepository merchantRepo;
    private final MerchantService merchantService;

    public AdminMerchantController(MerchantRepository merchantRepo, MerchantService merchantService) {
        this.merchantRepo = merchantRepo;
        this.merchantService = merchantService;
    }

    @GetMapping
    public List<Merchant> listMerchants() {
        return merchantRepo.findAll();
    }

    @SuppressWarnings("all")
    @GetMapping("/{id}")
    public ResponseEntity<?> getMerchant(@PathVariable UUID id) {
        return merchantRepo.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<Merchant> createMerchant(@RequestBody Merchant merchant) {
        return ResponseEntity.ok(merchantService.createMerchant(merchant));
    }

    @PostMapping("/{id}/approve-kyc")
    public ResponseEntity<?> approveMerchant(@PathVariable UUID id) {
        Merchant merchant = merchantService.approveKyc(id);
        return ResponseEntity.ok(Map.of(
            "message", "Merchant approved and activated",
            "apiKey", merchant.getApiKey()
        ));
    }

    @PostMapping("/{id}/regenerate-key")
    public ResponseEntity<?> regenerateKey(@PathVariable UUID id) {
        String newKey = merchantService.regenerateApiKey(id);
        return ResponseEntity.ok(Map.of(
            "message", "New API key generated",
            "apiKey", newKey
        ));
    }

    @PutMapping("/{id}/webhook")
    public ResponseEntity<?> updateWebhook(@PathVariable UUID id, @RequestBody Map<String, String> body) {
        String webhookUrl = body.get("webhookUrl");
        Merchant merchant = merchantService.updateWebhookUrl(id, webhookUrl);
        return ResponseEntity.ok(Map.of(
            "message", "Webhook URL updated successfully",
            "webhookUrl", merchant.getWebhookUrl()
        ));
    }

    @PostMapping("/{id}/suspend")
    public ResponseEntity<?> suspendMerchant(@PathVariable UUID id) {
        Merchant merchant = merchantService.findById(id);
        merchant.setStatus(MerchantStatus.SUSPENDED);
        merchantRepo.save(merchant);
        return ResponseEntity.ok(Map.of("message", "Merchant suspended"));
    }

    @SuppressWarnings("all")
    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteMerchant(@PathVariable UUID id) {
        merchantRepo.deleteById(id);
        return ResponseEntity.ok(Map.of("message", "Merchant profile removed"));
    }
}
