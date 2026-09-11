package com.fastkesh.controller.admin;

import com.fastkesh.dto.response.MessageResponse;
import com.fastkesh.dto.response.PageResponse;
import com.fastkesh.entity.Merchant;
import com.fastkesh.entity.MerchantStatus;
import com.fastkesh.repository.MerchantRepository;
import com.fastkesh.service.MerchantService;
import com.fastkesh.util.Paging;
import com.fastkesh.util.Specs;
import com.fastkesh.util.Summaries;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * AdminMerchantController — internal management of merchant profiles, status and
 * portal accounts.
 */
@RestController
@RequestMapping("/api/admin/merchants")
@RequiredArgsConstructor
public class AdminMerchantController {

    private final MerchantRepository merchantRepo;
    private final MerchantService merchantService;

    /** Newest first. {@code q}: business name or contact email. */
    @GetMapping
    public PageResponse<Merchant> listMerchants(@RequestParam(required = false) Integer page,
                                                @RequestParam(required = false) Integer size,
                                                @RequestParam(required = false) String status,
                                                @RequestParam(required = false) String q) {
        var spec = Specs.<Merchant>all(
                Specs.eq("status", Paging.parseEnum(MerchantStatus.class, status, "status")),
                Specs.search(q, "businessName", "contactEmail"));
        return PageResponse.of(merchantRepo.findAll(spec,
                        Paging.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"))),
                Summaries.counts(merchantRepo.countByStatus()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<Merchant> getMerchant(@PathVariable UUID id) {
        return merchantRepo.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<Merchant> createMerchant(@RequestBody Merchant merchant) {
        return ResponseEntity.ok(merchantService.createMerchant(merchant));
    }

    /** Admin edit of the merchant's profile fields. */
    @PutMapping("/{id}")
    public ResponseEntity<Merchant> updateMerchant(@PathVariable UUID id, @RequestBody Merchant updates) {
        return ResponseEntity.ok(merchantService.updateMerchant(id, updates));
    }

    @PostMapping("/{id}/approve-kyc")
    public ResponseEntity<?> approveMerchant(@PathVariable UUID id) {
        Merchant merchant = merchantService.approveKyc(id);
        // The secret key is never stored in plaintext, so it can't be echoed here —
        // the merchant generates / rolls it in their portal (API keys).
        return ResponseEntity.ok(Map.of(
                "message", "Merchant approved and activated",
                "apiKeyPrefix", merchant.getApiKeyPrefix() != null ? merchant.getApiKeyPrefix() : ""
        ));
    }

    @PostMapping("/{id}/activate")
    public ResponseEntity<MessageResponse> activateMerchant(@PathVariable UUID id) {
        merchantService.setStatus(id, MerchantStatus.ACTIVE);
        return ResponseEntity.ok(MessageResponse.of("Merchant activated"));
    }

    @PostMapping("/{id}/suspend")
    public ResponseEntity<MessageResponse> suspendMerchant(@PathVariable UUID id) {
        merchantService.setStatus(id, MerchantStatus.SUSPENDED);
        return ResponseEntity.ok(MessageResponse.of("Merchant suspended"));
    }

    @PostMapping("/{id}/regenerate-key")
    public ResponseEntity<?> regenerateKey(@PathVariable UUID id) {
        String newKey = merchantService.regenerateApiKey(id);
        return ResponseEntity.ok(Map.of("message", "New API key generated", "apiKey", newKey));
    }

    @PostMapping("/{id}/reset-password")
    public ResponseEntity<?> resetPassword(@PathVariable UUID id) {
        String tempPassword = merchantService.resetPortalPassword(id);
        return ResponseEntity.ok(Map.of(
                "message", "Temporary password issued — relay it to the merchant securely.",
                "tempPassword", tempPassword
        ));
    }

    @PutMapping("/{id}/webhook")
    public ResponseEntity<?> updateWebhook(@PathVariable UUID id, @RequestBody Map<String, String> body) {
        Merchant merchant = merchantService.updateWebhookUrl(id, body.get("webhookUrl"));
        return ResponseEntity.ok(Map.of(
                "message", "Webhook URL updated successfully",
                "webhookUrl", merchant.getWebhookUrl() != null ? merchant.getWebhookUrl() : ""
        ));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<MessageResponse> deleteMerchant(@PathVariable UUID id) {
        merchantRepo.deleteById(id);
        return ResponseEntity.ok(MessageResponse.of("Merchant profile removed"));
    }
}
