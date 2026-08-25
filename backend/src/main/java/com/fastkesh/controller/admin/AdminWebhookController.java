package com.fastkesh.controller.admin;

import com.fastkesh.entity.WebhookDelivery;
import com.fastkesh.repository.WebhookDeliveryRepository;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * AdminWebhookController
 * 
 * Provides administrative visibility into webhook delivery status and history.
 */
@RestController
@RequestMapping("/api/merchant/webhooks/admin")
public class AdminWebhookController {

    private final WebhookDeliveryRepository webhookRepo;
    private final com.fastkesh.service.WebhookRetryService retryService;

    public AdminWebhookController(WebhookDeliveryRepository webhookRepo, com.fastkesh.service.WebhookRetryService retryService) {
        this.webhookRepo = webhookRepo;
        this.retryService = retryService;
    }

    /**
     * Get webhook logs for a specific merchant.
     * Note: In this system, WebhookDelivery is linked to Transaction, which has merchantId.
     */
    @GetMapping("/logs")
    public List<WebhookDelivery> getAllLogs() {
        return webhookRepo.findAll();
    }

    @GetMapping("/logs/{merchantId}")
    public List<WebhookDelivery> getMerchantLogs(@PathVariable String merchantId) {
        return webhookRepo.findByMerchantIdOrderByCreatedAtDesc(merchantId);
    }

    @PostMapping("/retry/{id}")
    public org.springframework.http.ResponseEntity<?> retryWebhook(@PathVariable String id) {
        retryService.retryManual(id);
        return org.springframework.http.ResponseEntity.ok(java.util.Map.of("message", "Retry attempt triggered"));
    }
}
