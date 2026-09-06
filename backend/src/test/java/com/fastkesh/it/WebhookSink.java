package com.fastkesh.it;

import org.springframework.http.HttpHeaders;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;

/**
 * In-context receiver for the merchant webhooks the pipeline fires. Seeded
 * merchants point their {@code webhookUrl} here; {@link #received} is what the
 * tests assert on (payload + the signature/timestamp headers, so HMAC signing is
 * verified for real).
 */
@RestController
public class WebhookSink {

    static final String PATH = "/__it__/webhook";

    public record Hit(String body, String signature, String timestamp) {}

    private final List<Hit> received = new CopyOnWriteArrayList<>();

    @PostMapping(PATH)
    public void receive(@RequestBody String body,
                        @RequestHeader(value = "X-FastKesh-Signature", required = false) String signature,
                        @RequestHeader(value = "X-FastKesh-Timestamp", required = false) String timestamp) {
        received.add(new Hit(body, signature, timestamp));
    }

    public List<Hit> hits() {
        return List.copyOf(received);
    }

    public void clear() {
        received.clear();
    }
}
