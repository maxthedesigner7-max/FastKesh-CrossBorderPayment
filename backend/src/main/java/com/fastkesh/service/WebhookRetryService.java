package com.fastkesh.service;

import com.fastkesh.entity.WebhookDelivery;
import com.fastkesh.repository.WebhookDeliveryRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.client.RestTemplate;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Delivers queued webhooks. The first attempt happens as soon as the event is
 * queued (the caller is already off the request thread — see
 * {@code MerchantService.notifyMerchant}); failures retry on the documented
 * schedule — 1 min, 5 min, 15 min, 1 h — and a delivery is FAILED after the
 * fifth attempt. Any non-2xx answer is a failure, and its status code is kept
 * so the merchant's webhook log shows what their endpoint actually said.
 */
@Service
@Slf4j
public class WebhookRetryService {

    static final int MAX_ATTEMPTS = 5;
    /** Delay before retry n+1 after the n-th failed attempt (n = 1..4). */
    private static final int[] RETRY_DELAY_MINUTES = {1, 5, 15, 60};

    private final WebhookDeliveryRepository repository;
    private final RestTemplate restTemplate;
    private final WebhookUrlPolicy urlPolicy;

    public WebhookRetryService(WebhookDeliveryRepository repository, RestTemplate restTemplate,
                               WebhookUrlPolicy urlPolicy) {
        this.repository = repository;
        this.restTemplate = restTemplate;
        this.urlPolicy = urlPolicy;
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
        // Parked a minute out so the retry sweep can't pick it up while the
        // immediate first attempt below is still in flight.
        delivery.setNextRetryAt(LocalDateTime.now().plusMinutes(1));
        repository.save(delivery);

        log.info("[Webhook] Queued {} for merchant {}", event, merchantId);
        attemptDelivery(delivery);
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
        String url = delivery.getUrl();
        try {
            if (url == null || url.isBlank()) {
                throw new IllegalStateException("no webhook URL");
            }
            urlPolicy.validate(url); // again at send time — DNS may have changed since it was saved

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            headers.set("X-FastKesh-Signature", delivery.getSignature());
            if (delivery.getTimestamp() != null) {
                headers.set("X-FastKesh-Timestamp", String.valueOf(delivery.getTimestamp()));
            }
            ResponseEntity<String> res = restTemplate.postForEntity(url, new HttpEntity<>(delivery.getPayload(), headers), String.class);
            delivery.setResponseCode(res.getStatusCode().value());
            if (!res.getStatusCode().is2xxSuccessful()) {
                throw new IllegalStateException("endpoint answered " + res.getStatusCode().value());
            }

            delivery.setStatus("DELIVERED");
            log.info("[Webhook] Delivered {} to {} (attempt {})", delivery.getEventType(), url, delivery.getAttempts());
        } catch (RestClientResponseException e) {
            delivery.setResponseCode(e.getStatusCode().value());
            scheduleRetryOrFail(delivery, "HTTP " + e.getStatusCode().value());
        } catch (IllegalArgumentException e) {
            // Refused by the URL policy — retrying won't make an internal address public.
            delivery.setResponseCode(null);
            delivery.setStatus("FAILED");
            log.warn("[Webhook] {} to {} refused: {}", delivery.getEventType(), url, e.getMessage());
        } catch (Exception e) {
            scheduleRetryOrFail(delivery, e.getMessage());
        }
        repository.save(delivery);
    }

    private void scheduleRetryOrFail(WebhookDelivery delivery, String reason) {
        int attempt = delivery.getAttempts();
        if (attempt >= MAX_ATTEMPTS) {
            delivery.setStatus("FAILED");
            log.warn("[Webhook] {} to {} FAILED after {} attempts: {}",
                    delivery.getEventType(), delivery.getUrl(), attempt, reason);
            return;
        }
        int delay = RETRY_DELAY_MINUTES[Math.min(attempt, RETRY_DELAY_MINUTES.length) - 1];
        delivery.setStatus("RETRYING");
        delivery.setNextRetryAt(LocalDateTime.now().plusMinutes(delay));
        log.warn("[Webhook] {} to {} attempt {} failed ({}), retry in {} min",
                delivery.getEventType(), delivery.getUrl(), attempt, reason, delay);
    }

    public void retryManual(String deliveryId) {
        if (deliveryId == null || deliveryId.isBlank()) return;
        repository.findById(deliveryId).ifPresent(this::attemptDelivery);
    }
}
