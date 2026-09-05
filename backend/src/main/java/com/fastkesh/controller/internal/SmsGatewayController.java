package com.fastkesh.controller.internal;

import com.fastkesh.entity.WalletSighting;
import com.fastkesh.service.MatchingEngine;
import com.fastkesh.service.SmsParserService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.security.MessageDigest;
import java.nio.charset.StandardCharsets;

import java.util.Map;

@RestController
@RequestMapping("/api/internal/sms-gateway")
@RequiredArgsConstructor
@Slf4j
public class SmsGatewayController {

    private final SmsParserService smsParser;
    private final MatchingEngine matchingEngine;

    @org.springframework.beans.factory.annotation.Value("${app.internal.sms-gateway-secret}")
    private String gatewaySecret;

    /**
     * Endpoint for Agent "SMS Forwarder" apps to post incoming payment notifications.
     */
    @PostMapping("/forward")
    public ResponseEntity<?> receiveForwardedSms(
            @RequestHeader(value = "X-Internal-Secret", required = false) String incomingSecret,
            @RequestBody Map<String, String> payload) {

        if (incomingSecret == null || !timingSafeEquals(incomingSecret, gatewaySecret)) {
            log.warn("[SMS Gateway] Unauthorized access attempt — invalid or missing secret");
            return ResponseEntity.status(403).body("Unauthorized");
        }
        String sender = payload.get("sender");     // e.g. "bKash"
        String message = payload.get("message");   // e.g. "You have received Tk 500.00..."
        String agentPhone = payload.get("agentPhone"); // The phone number of the agent's device

        log.info("[SMS Gateway] Received SMS from sender={} for agent={}", sender, agentPhone);

        if (sender == null || message == null || agentPhone == null) {
            return ResponseEntity.badRequest().body("Missing required fields: sender, message, agentPhone");
        }

        SmsParserService.ParsedSms parsed = smsParser.parse(sender, message);
        if (parsed == null) {
            log.warn("[SMS Gateway] Could not parse SMS content from sender={}", sender);
            return ResponseEntity.ok(Map.of("status", "skipped", "reason", "unrecognized_format"));
        }

        log.info("[SMS Gateway] Parsed: provider={} trxId={} amount={}",
                parsed.provider(), parsed.trxId(), parsed.amount());

        // Record the sighting first — it is never lost, even if the customer has
        // not confirmed yet — then attempt an immediate match.
        WalletSighting sighting = matchingEngine.recordSighting(
                "SMS", parsed.provider(), agentPhone, null, null,
                parsed.trxId(), parsed.amount(), message);

        boolean matched = matchingEngine.ingestSighting(sighting.getId());

        return ResponseEntity.ok(Map.of(
                "status", matched ? "matched" : "recorded",
                "trxId", parsed.trxId(),
                "sightingId", sighting.getId().toString()));
    }

    private static boolean timingSafeEquals(String a, String b) {
        return MessageDigest.isEqual(
                a.getBytes(StandardCharsets.UTF_8),
                b.getBytes(StandardCharsets.UTF_8));
    }
}
