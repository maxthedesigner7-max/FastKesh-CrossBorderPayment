package com.fastkesh.controller.internal;

import com.fastkesh.entity.AgentDevice;
import com.fastkesh.entity.AgentProfile;
import com.fastkesh.entity.WalletSighting;
import com.fastkesh.repository.AgentProfileRepository;
import com.fastkesh.service.AgentDeviceService;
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
    private final AgentDeviceService agentDeviceService;
    private final AgentProfileRepository agentRepo;

    @org.springframework.beans.factory.annotation.Value("${app.internal.sms-gateway-secret}")
    private String gatewaySecret;

    /**
     * Endpoint for Agent "SMS Forwarder" apps to post incoming payment notifications.
     */
    @PostMapping("/forward")
    public ResponseEntity<?> receiveForwardedSms(
            @RequestHeader(value = "X-Internal-Secret", required = false) String incomingSecret,
            @RequestHeader(value = "X-Agent-Token", required = false) String agentToken,
            @RequestBody Map<String, String> payload) {

        String sender = payload.get("sender");     // e.g. "bKash"
        String message = payload.get("message");   // e.g. "You have received Tk 500.00..."
        String agentPhone;

        // Preferred auth: a per-agent device token — the agent is resolved from the
        // token, so the body's agentPhone (if any) is ignored.
        if (agentToken != null && !agentToken.isBlank()) {
            AgentDevice device = agentDeviceService.resolve(agentToken).orElse(null);
            AgentProfile agent = device == null ? null : agentRepo.findById(device.getAgentId()).orElse(null);
            if (agent == null) {
                log.warn("[SMS Gateway] Unknown or revoked X-Agent-Token");
                return ResponseEntity.status(403).body("Unknown or revoked device token");
            }
            agentPhone = agent.getPhone();
            log.info("[SMS Gateway] device {} -> agent {} sender={}", device.getId(), agent.getFullName(), sender);
        } else {
            // Legacy pilot path: shared secret + a body-supplied agentPhone.
            if (incomingSecret == null || !timingSafeEquals(incomingSecret, gatewaySecret)) {
                log.warn("[SMS Gateway] Unauthorized — no device token and invalid/missing X-Internal-Secret");
                return ResponseEntity.status(403).body("Unauthorized");
            }
            agentPhone = payload.get("agentPhone");
            log.info("[SMS Gateway] shared-secret post from sender={} for agent={}", sender, agentPhone);
        }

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
