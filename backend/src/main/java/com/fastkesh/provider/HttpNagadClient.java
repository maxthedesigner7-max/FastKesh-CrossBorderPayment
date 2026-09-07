package com.fastkesh.provider;

import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.*;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestTemplate;

import javax.crypto.Cipher;
import java.math.BigDecimal;
import java.security.KeyFactory;
import java.security.PrivateKey;
import java.security.PublicKey;
import java.security.Signature;
import java.security.spec.PKCS8EncodedKeySpec;
import java.security.spec.X509EncodedKeySpec;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Base64;
import java.util.Map;

/**
 * Real Nagad DFS merchant checkout against the sandbox or production.
 *
 * <p>Flow: <b>initialize</b> {@code /check-out/initialize/{merchantId}/{orderId}}
 * (Nagad returns an encrypted {@code paymentReferenceId} + {@code challenge}),
 * <b>complete</b> {@code /check-out/complete/{paymentRefId}} (Nagad returns a
 * {@code callBackUrl} to redirect the customer to), then <b>verify</b>
 * {@code /verify/payment/{payment_ref_id}} after the callback.
 *
 * <p>Every request body carries {@code sensitiveData} (the payload JSON,
 * RSA-encrypted with Nagad's public key, base64) and {@code signature} (the same
 * payload JSON signed SHA256withRSA with the merchant private key, base64).
 * Nagad's responses are the mirror image — {@code sensitiveData} decrypts with
 * the merchant private key.
 *
 * <p>Enable with {@code app.provider.nagad.mode=sandbox} plus
 * {@code merchant-id}, {@code merchant-private-key} (PKCS#8, base64, no PEM
 * armor) and {@code nagad-public-key} (X.509, base64). Untested here — it goes
 * live once Nagad issues sandbox credentials.
 */
@Component
@ConditionalOnProperty(name = "app.provider.nagad.mode", havingValue = "sandbox")
@Slf4j
public class HttpNagadClient implements NagadClient {

    private static final DateTimeFormatter TS = DateTimeFormatter.ofPattern("yyyyMMddHHmmss");
    private static final String BDT_CURRENCY_CODE = "050";

    private final RestTemplate http;
    private final ObjectMapper json = new ObjectMapper();
    private final boolean enabled;
    private final String base;
    private final String merchantId;
    private final PrivateKey merchantPrivateKey;
    private final PublicKey nagadPublicKey;

    public HttpNagadClient(RestTemplate http,
                           @Value("${app.provider.nagad.enabled:false}") boolean enabled,
                           @Value("${app.provider.nagad.base-url:https://sandbox.mynagad.com/remote-payment-gateway-1.0/api/dfs}") String base,
                           @Value("${app.provider.nagad.merchant-id:}") String merchantId,
                           @Value("${app.provider.nagad.merchant-private-key:}") String merchantPrivateKey,
                           @Value("${app.provider.nagad.nagad-public-key:}") String nagadPublicKey) {
        this.http = http;
        this.enabled = enabled;
        this.base = base.replaceAll("/+$", "");
        this.merchantId = merchantId;
        this.merchantPrivateKey = merchantPrivateKey.isBlank() ? null : readPrivateKey(merchantPrivateKey);
        this.nagadPublicKey = nagadPublicKey.isBlank() ? null : readPublicKey(nagadPublicKey);
    }

    @Override
    public boolean isEnabled() {
        return enabled && !merchantId.isBlank() && merchantPrivateKey != null && nagadPublicKey != null;
    }

    // ── initialize + complete ──────────────────────────────────────────────

    @Override
    @SuppressWarnings("unchecked")
    public CreateResult createPayment(BigDecimal amount, String currency, String orderId, String callbackUrl) {
        String now = LocalDateTime.now().format(TS);

        // 1. initialize
        String initPlain = writeJson(Map.of(
                "merchantId", merchantId,
                "datetime", now,
                "orderId", orderId,
                "challenge", randomChallenge()));
        Map<String, Object> initBody = Map.of(
                "dateTime", now,
                "sensitiveData", encrypt(initPlain),
                "signature", sign(initPlain));
        Map<String, Object> initResp = post(base + "/check-out/initialize/" + merchantId + "/" + orderId, initBody);
        Map<String, Object> initData = decryptResponse(initResp);
        String paymentRefId = String.valueOf(initData.get("paymentReferenceId"));
        String challenge = String.valueOf(initData.get("challenge"));

        // 2. complete
        String completePlain = writeJson(Map.of(
                "merchantId", merchantId,
                "orderId", orderId,
                "currencyCode", BDT_CURRENCY_CODE,
                "amount", amount.toPlainString(),
                "challenge", challenge));
        Map<String, Object> completeBody = Map.of(
                "sensitiveData", encrypt(completePlain),
                "signature", sign(completePlain),
                "merchantCallbackURL", callbackUrl);
        Map<String, Object> completeResp = post(base + "/check-out/complete/" + paymentRefId, completeBody);

        String callBackUrl = String.valueOf(completeResp.get("callBackUrl"));
        if (callBackUrl == null || callBackUrl.equals("null")) {
            throw new IllegalStateException("Nagad complete returned no callBackUrl: " + completeResp);
        }
        return new CreateResult(paymentRefId, callBackUrl);
    }

    // ── verify ────────────────────────────────────────────────────────────

    @Override
    @SuppressWarnings("unchecked")
    public VerifyResult verifyPayment(String paymentReferenceId) {
        Map<String, Object> r = get(base + "/verify/payment/" + paymentReferenceId);
        boolean ok = "Success".equalsIgnoreCase(String.valueOf(r.get("status")));
        BigDecimal amt = r.get("amount") != null ? new BigDecimal(String.valueOf(r.get("amount"))) : null;
        String trxId = String.valueOf(r.getOrDefault("issuerPaymentRefNo", r.get("paymentRefId")));
        return new VerifyResult(ok, trxId, amt, String.valueOf(r.get("orderId")), r.toString());
    }

    // ── HTTP ──────────────────────────────────────────────────────────────

    private HttpHeaders headers() {
        HttpHeaders h = new HttpHeaders();
        h.setContentType(MediaType.APPLICATION_JSON);
        h.set("X-KM-IP-V4", "0.0.0.0");
        h.set("X-KM-Client-Type", "PC_WEB");
        h.set("X-KM-Api-Version", "v-0.2.0");
        return h;
    }

    @SuppressWarnings("unchecked")
    private Map<String, Object> post(String url, Map<String, Object> body) {
        Map<String, Object> r = http.postForObject(url, new HttpEntity<>(body, headers()), Map.class);
        if (r == null) throw new IllegalStateException("Nagad POST " + url + " returned null");
        return r;
    }

    @SuppressWarnings("unchecked")
    private Map<String, Object> get(String url) {
        Map<String, Object> r = http.exchange(url, HttpMethod.GET, new HttpEntity<>(headers()), Map.class).getBody();
        if (r == null) throw new IllegalStateException("Nagad GET " + url + " returned null");
        return r;
    }

    // ── crypto ────────────────────────────────────────────────────────────

    private String encrypt(String plain) {
        try {
            Cipher c = Cipher.getInstance("RSA/ECB/PKCS1Padding");
            c.init(Cipher.ENCRYPT_MODE, nagadPublicKey);
            return Base64.getEncoder().encodeToString(c.doFinal(plain.getBytes(java.nio.charset.StandardCharsets.UTF_8)));
        } catch (Exception e) {
            throw new IllegalStateException("Nagad encrypt failed", e);
        }
    }

    private String sign(String plain) {
        try {
            Signature s = Signature.getInstance("SHA256withRSA");
            s.initSign(merchantPrivateKey);
            s.update(plain.getBytes(java.nio.charset.StandardCharsets.UTF_8));
            return Base64.getEncoder().encodeToString(s.sign());
        } catch (Exception e) {
            throw new IllegalStateException("Nagad sign failed", e);
        }
    }

    @SuppressWarnings("unchecked")
    private Map<String, Object> decryptResponse(Map<String, Object> resp) {
        Object sensitive = resp.get("sensitiveData");
        if (sensitive == null) throw new IllegalStateException("Nagad response has no sensitiveData: " + resp);
        try {
            Cipher c = Cipher.getInstance("RSA/ECB/PKCS1Padding");
            c.init(Cipher.DECRYPT_MODE, merchantPrivateKey);
            byte[] plain = c.doFinal(Base64.getDecoder().decode(String.valueOf(sensitive)));
            return json.readValue(plain, Map.class);
        } catch (Exception e) {
            throw new IllegalStateException("Nagad decrypt failed", e);
        }
    }

    private static PrivateKey readPrivateKey(String base64Pkcs8) {
        try {
            byte[] der = Base64.getDecoder().decode(stripArmor(base64Pkcs8));
            return KeyFactory.getInstance("RSA").generatePrivate(new PKCS8EncodedKeySpec(der));
        } catch (Exception e) {
            throw new IllegalStateException("Bad Nagad merchant private key", e);
        }
    }

    private static PublicKey readPublicKey(String base64X509) {
        try {
            byte[] der = Base64.getDecoder().decode(stripArmor(base64X509));
            return KeyFactory.getInstance("RSA").generatePublic(new X509EncodedKeySpec(der));
        } catch (Exception e) {
            throw new IllegalStateException("Bad Nagad public key", e);
        }
    }

    private static String stripArmor(String pem) {
        return pem.replaceAll("-----BEGIN (?:RSA )?(?:PRIVATE|PUBLIC) KEY-----", "")
                .replaceAll("-----END (?:RSA )?(?:PRIVATE|PUBLIC) KEY-----", "")
                .replaceAll("\\s", "");
    }

    private String writeJson(Map<String, ?> m) {
        try {
            return json.writeValueAsString(m);
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }

    private static String randomChallenge() {
        byte[] b = new byte[20];
        new java.security.SecureRandom().nextBytes(b);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(b);
    }
}
