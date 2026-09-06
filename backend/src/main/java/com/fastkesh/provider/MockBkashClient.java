package com.fastkesh.provider;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.security.SecureRandom;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Fake bKash PGW. createPayment returns a link to FastKesh's own
 * /api/pay/bkash/mock/{paymentId} "approve or decline" page; executePayment
 * returns the stored invoice + amount as Completed. Exercises the full
 * create → redirect → callback → execute → sighting → match path locally.
 */
@Component
@ConditionalOnProperty(name = "app.provider.bkash.mode", havingValue = "mock", matchIfMissing = true)
@Slf4j
public class MockBkashClient implements BkashClient {

    private record Pending(String invoice, BigDecimal amount) {}
    private final Map<String, Pending> pending = new ConcurrentHashMap<>();
    private final SecureRandom rng = new SecureRandom();

    private final boolean enabled;
    private final String baseUrl;

    public MockBkashClient(@Value("${app.provider.bkash.enabled:false}") boolean enabled,
                           @Value("${app.payment-page.base-url:http://localhost:8080/pay}") String payBase) {
        this.enabled = enabled;
        // strip the trailing /pay to get the server origin
        this.baseUrl = payBase.replaceAll("/pay/?$", "");
    }

    @Override public boolean isEnabled() { return enabled; }

    @Override
    public CreateResult createPayment(BigDecimal amount, String currency, String merchantInvoiceNumber, String callbackUrl) {
        String paymentId = "MOCK-" + hex(12);
        pending.put(paymentId, new Pending(merchantInvoiceNumber, amount));
        String url = baseUrl + "/api/pay/bkash/mock/" + paymentId
                + "?callback=" + java.net.URLEncoder.encode(callbackUrl, java.nio.charset.StandardCharsets.UTF_8);
        log.info("[MockBkash] create paymentId={} invoice={} amount={}", paymentId, merchantInvoiceNumber, amount);
        return new CreateResult(paymentId, url);
    }

    @Override
    public ExecuteResult executePayment(String paymentId) {
        Pending p = pending.remove(paymentId);
        if (p == null) return new ExecuteResult(false, null, null, null, "{\"message\":\"unknown paymentId\"}");
        String trxId = "MCK" + hex(8).toUpperCase();
        return new ExecuteResult(true, trxId, p.amount(), p.invoice(),
                "{\"transactionStatus\":\"Completed\",\"trxID\":\"" + trxId + "\"}");
    }

    private String hex(int bytes) {
        byte[] b = new byte[bytes];
        rng.nextBytes(b);
        StringBuilder sb = new StringBuilder();
        for (byte x : b) sb.append(String.format("%02x", x));
        return sb.toString();
    }
}
