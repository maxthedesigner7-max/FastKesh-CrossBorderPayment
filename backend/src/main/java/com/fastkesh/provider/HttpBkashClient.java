package com.fastkesh.provider;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.*;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestTemplate;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.Map;

/**
 * Real bKash tokenized checkout against the sandbox or production.
 *
 * Flow: grant an id_token (cached ~50 min), create a payment (returns bkashURL to
 * redirect the customer to), then execute it after the callback. Set
 * {@code app.provider.bkash.mode=sandbox} (base
 * https://tokenized.sandbox.bka.sh/v1.2.0-beta) plus the four credentials.
 */
@Component
@ConditionalOnProperty(name = "app.provider.bkash.mode", havingValue = "sandbox")
@Slf4j
public class HttpBkashClient implements BkashClient {

    private final RestTemplate http;
    private final String base, appKey, appSecret, username, password;
    private final boolean enabled;

    private volatile String idToken;
    private volatile Instant idTokenExpiry = Instant.EPOCH;

    public HttpBkashClient(RestTemplate http,
                           @Value("${app.provider.bkash.enabled:false}") boolean enabled,
                           @Value("${app.provider.bkash.base-url:https://tokenized.sandbox.bka.sh/v1.2.0-beta}") String base,
                           @Value("${app.provider.bkash.app-key:}") String appKey,
                           @Value("${app.provider.bkash.app-secret:}") String appSecret,
                           @Value("${app.provider.bkash.username:}") String username,
                           @Value("${app.provider.bkash.password:}") String password) {
        this.http = http;
        this.enabled = enabled;
        this.base = base.replaceAll("/+$", "");
        this.appKey = appKey; this.appSecret = appSecret; this.username = username; this.password = password;
    }

    @Override
    public boolean isEnabled() {
        return enabled && !appKey.isBlank() && !appSecret.isBlank() && !username.isBlank() && !password.isBlank();
    }

    @SuppressWarnings("unchecked")
    private synchronized String token() {
        if (idToken != null && Instant.now().isBefore(idTokenExpiry)) return idToken;
        HttpHeaders h = new HttpHeaders();
        h.setContentType(MediaType.APPLICATION_JSON);
        h.set("username", username);
        h.set("password", password);
        Map<String, Object> body = Map.of("app_key", appKey, "app_secret", appSecret);
        Map<String, Object> r = http.postForObject(base + "/tokenized/checkout/token/grant",
                new HttpEntity<>(body, h), Map.class);
        if (r == null || r.get("id_token") == null) throw new IllegalStateException("bKash token grant failed: " + r);
        idToken = String.valueOf(r.get("id_token"));
        long ttl = r.get("expires_in") instanceof Number n ? n.longValue() : 3000L;
        idTokenExpiry = Instant.now().plusSeconds(Math.max(60, ttl - 120));
        return idToken;
    }

    private HttpHeaders authed() {
        HttpHeaders h = new HttpHeaders();
        h.setContentType(MediaType.APPLICATION_JSON);
        h.set("Authorization", token());
        h.set("X-APP-Key", appKey);
        return h;
    }

    @Override
    @SuppressWarnings("unchecked")
    public CreateResult createPayment(BigDecimal amount, String currency, String merchantInvoiceNumber, String callbackUrl) {
        Map<String, Object> body = Map.of(
                "mode", "0011",
                "payerReference", merchantInvoiceNumber,
                "callbackURL", callbackUrl,
                "amount", amount.toPlainString(),
                "currency", currency == null ? "BDT" : currency,
                "intent", "sale",
                "merchantInvoiceNumber", merchantInvoiceNumber);
        Map<String, Object> r = http.postForObject(base + "/tokenized/checkout/create",
                new HttpEntity<>(body, authed()), Map.class);
        if (r == null || r.get("paymentID") == null) throw new IllegalStateException("bKash create failed: " + r);
        return new CreateResult(String.valueOf(r.get("paymentID")), String.valueOf(r.get("bkashURL")));
    }

    @Override
    @SuppressWarnings("unchecked")
    public ExecuteResult executePayment(String paymentId) {
        Map<String, Object> r;
        try {
            r = http.postForObject(base + "/tokenized/checkout/execute",
                    new HttpEntity<>(Map.of("paymentID", paymentId), authed()), Map.class);
        } catch (RuntimeException e) {
            log.warn("[bKash] execute {} failed, trying query: {}", paymentId, e.getMessage());
            r = http.postForObject(base + "/tokenized/checkout/payment/status",
                    new HttpEntity<>(Map.of("paymentID", paymentId), authed()), Map.class);
        }
        if (r == null) return new ExecuteResult(false, null, null, null, "null");
        boolean ok = "Completed".equalsIgnoreCase(String.valueOf(r.get("transactionStatus")));
        BigDecimal amt = r.get("amount") != null ? new BigDecimal(String.valueOf(r.get("amount"))) : null;
        return new ExecuteResult(ok, String.valueOf(r.get("trxID")), amt,
                String.valueOf(r.getOrDefault("merchantInvoiceNumber", null)), r.toString());
    }
}
