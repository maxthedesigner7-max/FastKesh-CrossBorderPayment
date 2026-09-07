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
 * Fake Nagad PG. createPayment returns a link to FastKesh's own
 * /api/pay/nagad/mock/{ref} "approve or decline" page; verifyPayment returns the
 * stored order + amount as Success. Exercises the full
 * create → redirect → callback → verify → sighting → match path locally.
 */
@Component
@ConditionalOnProperty(name = "app.provider.nagad.mode", havingValue = "mock", matchIfMissing = true)
@Slf4j
public class MockNagadClient implements NagadClient {

    private record Pending(String orderId, BigDecimal amount) {}
    private final Map<String, Pending> pending = new ConcurrentHashMap<>();
    private final SecureRandom rng = new SecureRandom();

    private final boolean enabled;
    private final String baseUrl;

    public MockNagadClient(@Value("${app.provider.nagad.enabled:false}") boolean enabled,
                           @Value("${app.payment-page.base-url:http://localhost:8080/pay}") String payBase) {
        this.enabled = enabled;
        this.baseUrl = payBase.replaceAll("/pay/?$", "");
    }

    @Override public boolean isEnabled() { return enabled; }

    @Override
    public CreateResult createPayment(BigDecimal amount, String currency, String orderId, String callbackUrl) {
        String ref = "MOCKNGD-" + hex(12);
        pending.put(ref, new Pending(orderId, amount));
        String url = baseUrl + "/api/pay/nagad/mock/" + ref
                + "?callback=" + java.net.URLEncoder.encode(callbackUrl, java.nio.charset.StandardCharsets.UTF_8);
        log.info("[MockNagad] create ref={} order={} amount={}", ref, orderId, amount);
        return new CreateResult(ref, url);
    }

    @Override
    public VerifyResult verifyPayment(String paymentReferenceId) {
        Pending p = pending.remove(paymentReferenceId);
        if (p == null) return new VerifyResult(false, null, null, null, "{\"status\":\"Aborted\",\"message\":\"unknown reference\"}");
        String trxId = "NGD" + hex(8).toUpperCase();
        return new VerifyResult(true, trxId, p.amount(), p.orderId(),
                "{\"status\":\"Success\",\"issuerPaymentRefNo\":\"" + trxId + "\",\"amount\":\"" + p.amount().toPlainString() + "\"}");
    }

    private String hex(int bytes) {
        byte[] b = new byte[bytes];
        rng.nextBytes(b);
        StringBuilder sb = new StringBuilder();
        for (byte x : b) sb.append(String.format("%02x", x));
        return sb.toString();
    }
}
