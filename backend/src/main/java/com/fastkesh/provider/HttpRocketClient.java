package com.fastkesh.provider;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.*;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.util.UriComponentsBuilder;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.util.Map;

/**
 * Real Rocket (DBBL Mobile Banking) merchant checkout against the sandbox or
 * production.
 *
 * <p>Flow: <b>create</b> {@code POST {base}/payment/create} with the order and an
 * HMAC-SHA256 signature over {@code merchantId|orderId|amount|currency}; Rocket
 * returns a {@code redirectURL} to send the customer to. After the customer pays,
 * Rocket redirects to our callback with {@code reference} + {@code status}, and
 * <b>verify</b> {@code GET {base}/payment/verify} confirms it (signed the same way).
 *
 * <p>Enable with {@code app.provider.rocket.mode=sandbox} plus
 * {@code merchant-id}, {@code api-key} and {@code api-secret}. DBBL does not
 * publish a single canonical hosted-checkout REST contract, so the exact
 * endpoint paths, parameter names and signature recipe here are a best effort —
 * expect to reconcile them with the integration pack once Rocket issues sandbox
 * credentials. Untested here.
 */
@Component
@ConditionalOnProperty(name = "app.provider.rocket.mode", havingValue = "sandbox")
@Slf4j
public class HttpRocketClient implements RocketClient {

    private final RestTemplate http;
    private final boolean enabled;
    private final String base;
    private final String merchantId;
    private final String apiKey;
    private final String apiSecret;

    public HttpRocketClient(RestTemplate http,
                            @Value("${app.provider.rocket.enabled:false}") boolean enabled,
                            @Value("${app.provider.rocket.base-url:https://sandbox.rocket.com.bd/merchant/api/v1}") String base,
                            @Value("${app.provider.rocket.merchant-id:}") String merchantId,
                            @Value("${app.provider.rocket.api-key:}") String apiKey,
                            @Value("${app.provider.rocket.api-secret:}") String apiSecret) {
        this.http = http;
        this.enabled = enabled;
        this.base = base.replaceAll("/+$", "");
        this.merchantId = merchantId;
        this.apiKey = apiKey;
        this.apiSecret = apiSecret;
    }

    @Override
    public boolean isEnabled() {
        return enabled && !merchantId.isBlank() && !apiKey.isBlank() && !apiSecret.isBlank();
    }

    @Override
    @SuppressWarnings("unchecked")
    public CreateResult createPayment(BigDecimal amount, String currency, String orderId, String callbackUrl) {
        String amt = amount.toPlainString();
        String ccy = currency == null ? "BDT" : currency;
        Map<String, Object> body = Map.of(
                "merchantId", merchantId,
                "orderId", orderId,
                "amount", amt,
                "currency", ccy,
                "callbackURL", callbackUrl,
                "signature", sign(merchantId + "|" + orderId + "|" + amt + "|" + ccy));
        Map<String, Object> r = http.postForObject(base + "/payment/create", new HttpEntity<>(body, headers()), Map.class);
        if (r == null || r.get("redirectURL") == null) {
            throw new IllegalStateException("Rocket create failed: " + r);
        }
        String ref = String.valueOf(r.getOrDefault("reference", r.get("paymentRef")));
        return new CreateResult(ref, String.valueOf(r.get("redirectURL")));
    }

    @Override
    @SuppressWarnings("unchecked")
    public VerifyResult verifyPayment(String reference) {
        String url = UriComponentsBuilder.fromHttpUrl(base + "/payment/verify")
                .queryParam("merchantId", merchantId)
                .queryParam("reference", reference)
                .queryParam("signature", sign(merchantId + "|" + reference))
                .toUriString();
        Map<String, Object> r = http.exchange(url, HttpMethod.GET, new HttpEntity<>(headers()), Map.class).getBody();
        if (r == null) return new VerifyResult(false, null, null, null, "null");
        boolean ok = "SUCCESS".equalsIgnoreCase(String.valueOf(r.get("status")))
                || "Completed".equalsIgnoreCase(String.valueOf(r.get("status")));
        BigDecimal amt = r.get("amount") != null ? new BigDecimal(String.valueOf(r.get("amount"))) : null;
        String trxId = String.valueOf(r.getOrDefault("txnId", r.get("transactionId")));
        return new VerifyResult(ok, trxId, amt, String.valueOf(r.getOrDefault("orderId", null)), r.toString());
    }

    private HttpHeaders headers() {
        HttpHeaders h = new HttpHeaders();
        h.setContentType(MediaType.APPLICATION_JSON);
        h.set("X-Api-Key", apiKey);
        return h;
    }

    private String sign(String data) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(apiSecret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            byte[] raw = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
            StringBuilder sb = new StringBuilder(raw.length * 2);
            for (byte b : raw) sb.append(String.format("%02x", b));
            return sb.toString();
        } catch (Exception e) {
            throw new IllegalStateException("Rocket signature failed", e);
        }
    }
}
