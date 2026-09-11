package com.fastkesh.controller.admin;

import com.fastkesh.dto.response.PageResponse;
import com.fastkesh.entity.WebhookDelivery;
import com.fastkesh.repository.WebhookDeliveryRepository;
import com.fastkesh.service.WebhookRetryService;
import com.fastkesh.util.Paging;
import com.fastkesh.util.Specs;
import com.fastkesh.util.Summaries;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Locale;
import java.util.Map;

/**
 * Admin visibility into webhook deliveries across all merchants.
 *
 * <p>Lives under {@code /api/admin/**} (admin roles only). It used to sit at
 * {@code /api/merchant/webhooks/admin}, which any merchant login could reach —
 * exposing every merchant's delivery payloads and retries.
 */
@RestController
@RequestMapping("/api/admin/webhook-deliveries")
public class AdminWebhookController {

    private static final Sort NEWEST_FIRST = Sort.by(Sort.Direction.DESC, "createdAt");

    private final WebhookDeliveryRepository webhookRepo;
    private final WebhookRetryService retryService;

    public AdminWebhookController(WebhookDeliveryRepository webhookRepo, WebhookRetryService retryService) {
        this.webhookRepo = webhookRepo;
        this.retryService = retryService;
    }

    /** All deliveries, newest first. {@code status}: DELIVERED | RETRYING | FAILED; {@code q}: event, URL, merchant or transaction id. */
    @GetMapping
    public PageResponse<WebhookDelivery> list(@RequestParam(required = false) Integer page,
                                              @RequestParam(required = false) Integer size,
                                              @RequestParam(required = false) String status,
                                              @RequestParam(required = false) String q) {
        String st = status == null || status.isBlank() || status.equalsIgnoreCase("ALL")
                ? null : status.trim().toUpperCase(Locale.ROOT);
        var spec = Specs.<WebhookDelivery>all(Specs.eq("status", st),
                Specs.search(q, "eventType", "url", "merchantId", "transactionId"));
        return PageResponse.of(webhookRepo.findAll(spec, Paging.of(page, size, NEWEST_FIRST)),
                Summaries.counts(webhookRepo.countByStatus()));
    }

    /** One merchant's deliveries (admin merchant drawer). */
    @GetMapping("/merchant/{merchantId}")
    public PageResponse<WebhookDelivery> forMerchant(@PathVariable String merchantId,
                                                     @RequestParam(required = false) Integer page,
                                                     @RequestParam(required = false) Integer size) {
        return PageResponse.of(webhookRepo.findAll(Specs.<WebhookDelivery>eq("merchantId", merchantId),
                Paging.of(page, size, NEWEST_FIRST)));
    }

    @PostMapping("/{id}/retry")
    public ResponseEntity<?> retryWebhook(@PathVariable String id) {
        retryService.retryManual(id);
        return ResponseEntity.ok(Map.of("message", "Retry attempt triggered"));
    }
}
