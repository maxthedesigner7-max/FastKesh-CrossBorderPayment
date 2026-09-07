package com.fastkesh.controller.admin;

import com.fastkesh.entity.SightingStatus;
import com.fastkesh.entity.WalletSighting;
import com.fastkesh.provider.BkashClient;
import com.fastkesh.provider.NagadClient;
import com.fastkesh.provider.RocketClient;
import com.fastkesh.repository.WalletSightingRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Read-only status of the payment rails. The three official rails (bKash / Nagad
 * / Rocket) are configured entirely through {@code app.provider.*} environment
 * variables; this surfaces which are on, which mode they run in, and their
 * recent activity, so an operator isn't flying blind. The agent-SMS fallback
 * rail is shown alongside for a complete picture.
 */
@RestController
@RequestMapping("/api/admin/payment-rails")
@RequiredArgsConstructor
public class AdminPaymentRailsController {

    private final BkashClient bkash;
    private final NagadClient nagad;
    private final RocketClient rocket;
    private final WalletSightingRepository sightingRepo;

    @Value("${app.provider.bkash.mode:mock}") private String bkashMode;
    @Value("${app.provider.nagad.mode:mock}") private String nagadMode;
    @Value("${app.provider.rocket.mode:mock}") private String rocketMode;

    @Value("${app.provider.bkash.base-url:}") private String bkashBaseUrl;
    @Value("${app.provider.nagad.base-url:}") private String nagadBaseUrl;
    @Value("${app.provider.rocket.base-url:}") private String rocketBaseUrl;

    @GetMapping
    public Map<String, Object> rails() {
        LocalDateTime dayAgo = LocalDateTime.now().minusHours(24);
        List<Map<String, Object>> rails = new ArrayList<>();

        rails.add(officialRail("bKash", "BKASH", "BKASH_API", bkash.isEnabled(), bkashMode, bkashBaseUrl, dayAgo));
        rails.add(officialRail("Nagad", "NAGAD", "NAGAD_API", nagad.isEnabled(), nagadMode, nagadBaseUrl, dayAgo));
        rails.add(officialRail("Rocket", "ROCKET", "ROCKET_API", rocket.isEnabled(), rocketMode, rocketBaseUrl, dayAgo));
        rails.add(smsRail(dayAgo));

        return Map.of("rails", rails, "generatedAt", LocalDateTime.now().toString());
    }

    private Map<String, Object> officialRail(String name, String provider, String source,
                                             boolean enabled, String mode, String baseUrl, LocalDateTime since) {
        Map<String, Object> m = baseMetrics(source, since);
        m.put("rail", name);
        m.put("kind", "OFFICIAL_API");
        m.put("provider", provider);
        m.put("source", source);
        m.put("enabled", enabled);
        m.put("mode", mode);
        m.put("baseUrl", "live".equalsIgnoreCase(mode) || "sandbox".equalsIgnoreCase(mode) ? baseUrl : null);
        m.put("status", !enabled ? "OFF" : mode == null ? "OFF" : mode.toUpperCase());
        m.put("note", "Configured via app.provider." + provider.toLowerCase() + ".* environment variables.");
        return m;
    }

    private Map<String, Object> smsRail(LocalDateTime since) {
        Map<String, Object> m = baseMetrics("SMS", since);
        long recent = (long) m.get("sightings24h");
        m.put("rail", "Agent SMS");
        m.put("kind", "AGENT_SMS");
        m.put("provider", "AGENT");
        m.put("source", "SMS");
        m.put("enabled", true);
        m.put("mode", "agent-sms");
        m.put("baseUrl", null);
        m.put("status", recent > 0 ? "ACTIVE" : "IDLE");
        m.put("note", "Always-on fallback. Fed by the agent SMS-forwarder app via /api/internal/sms-gateway/forward.");
        return m;
    }

    private Map<String, Object> baseMetrics(String source, LocalDateTime since) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("sightings24h", sightingRepo.countBySourceAndSightedAtAfter(source, since));
        m.put("matched24h", sightingRepo.countBySourceAndStatusAndSightedAtAfter(source, SightingStatus.MATCHED, since));
        m.put("lastActivityAt", sightingRepo.findFirstBySourceOrderBySightedAtDesc(source)
                .map(WalletSighting::getSightedAt)
                .map(LocalDateTime::toString)
                .orElse(null));
        return m;
    }
}
