package com.fastkesh.service;

import com.fastkesh.entity.WebhookDelivery;
import com.fastkesh.repository.WebhookDeliveryRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.time.LocalDateTime;
import java.util.List;

@Service
@Slf4j
public class WebhookRetryService {

    private final WebhookDeliveryRepository repository;
    private final RestTemplate restTemplate;

    public WebhookRetryService(WebhookDeliveryRepository repository, RestTemplate restTemplate) {
        this.repository = repository;
        this.restTemplate = restTemplate;
    }

    public void queueWebhook(String merchantId, String transactionId, String event, String url, String payload, String signature, Long timestamp) {
        WebhookDelivery delivery = new WebhookDelivery();
        delivery.setMerchantId(merchantId);
        delivery.setTransactionId(transactionId);
        delivery.setEventType(event);
        delivery.setUrl(url);
        delivery.setPayload(payload);
        delivery.setSignature(signature);
        delivery.setTimestamp(timestamp);
        delivery.setAttempts(0);
        delivery.setStatus("RETRYING");
        delivery.setNextRetryAt(LocalDateTime.now());
        log.debug("[WebhookRetry] Saving delivery. Payload length: {}",
                 delivery.getPayload() != null ? delivery.getPayload().length() : 0);

        repository.save(delivery);
        
        log.info("🚀 [Webhook] Queued {} signal for merchant {}", event, merchantId);
    }

    @Scheduled(fixedDelay = 60000)
    public void processRetries() {
        List<WebhookDelivery> pending = repository.findPendingRetries(LocalDateTime.now());

        for (WebhookDelivery delivery : pending) {
            attemptDelivery(delivery);
        }
    }

    private void attemptDelivery(WebhookDelivery delivery) {
        delivery.setAttempts(delivery.getAttempts() + 1);
        
        try {
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            headers.set("X-FastKesh-Signature", delivery.getSignature());
            if (delivery.getTimestamp() != null) {
                headers.set("X-FastKesh-Timestamp", String.valueOf(delivery.getTimestamp()));
            }
            HttpEntity<String> request = new HttpEntity<>(delivery.getPayload(), headers);

            String url = delivery.getUrl();
            if (url != null) {
                restTemplate.postForEntity(url, request, String.class);
            }
            
            delivery.setStatus("DELIVERED");
            delivery.setResponseCode(200);
            log.info("✅ [Webhook] Successfully delivered {} to {}", delivery.getEventType(), delivery.getUrl());
            
        } catch (Exception e) {
            log.warn("❌ [Webhook] Delivery attempt {} failed for {}: {}", delivery.getAttempts(), delivery.getUrl(), e.getMessage());
            
            if (delivery.getAttempts() >= 5) {
                delivery.setStatus("FAILED");
            } else {
                // Exponential backoff: 1m, 5m, 15m, 1h
                int delayMinutes = (int) Math.pow(5, delivery.getAttempts() - 1);
                delivery.setNextRetryAt(LocalDateTime.now().plusMinutes(delayMinutes));
                delivery.setResponseCode(500); // General error code
            }
        }
        
        repository.save(delivery);
    }
        
    public void retryManual(String deliveryId) {
        if (deliveryId == null) return;
        try {
            java.util.UUID uuid = java.util.UUID.fromString(deliveryId);
            repository.findById(java.util.Objects.requireNonNull(uuid.toString())).ifPresent(this::attemptDelivery);
        } catch (Exception e) {
            repository.findById(deliveryId).ifPresent(this::attemptDelivery);
        }
    }
}
