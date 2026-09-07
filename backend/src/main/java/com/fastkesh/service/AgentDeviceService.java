package com.fastkesh.service;

import com.fastkesh.entity.AgentDevice;
import com.fastkesh.repository.AgentDeviceRepository;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.util.Base64;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * Per-agent SMS-forwarder device tokens. The plaintext token is returned once by
 * {@link #issue}; only its SHA-256 hex is stored. {@link #resolve} authenticates
 * an inbound {@code X-Agent-Token} and bumps {@code last_seen_at}.
 */
@Service
@RequiredArgsConstructor
public class AgentDeviceService {

    private static final Logger log = LoggerFactory.getLogger(AgentDeviceService.class);
    private static final int MAX_ACTIVE_PER_AGENT = 5;
    private static final SecureRandom RNG = new SecureRandom();

    private final AgentDeviceRepository repo;
    private final ApiKeyService apiKeyService; // reuse its SHA-256 hex hasher

    public record Issued(AgentDevice device, String token) {}

    @Transactional
    public Issued issue(UUID agentId, String label) {
        if (repo.countByAgentIdAndRevokedFalse(agentId) >= MAX_ACTIVE_PER_AGENT) {
            throw new IllegalStateException("This agent already has the maximum of "
                    + MAX_ACTIVE_PER_AGENT + " active devices — revoke one first.");
        }
        byte[] bytes = new byte[32];
        RNG.nextBytes(bytes);
        String token = "sk_agtdev_" + Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);

        AgentDevice d = new AgentDevice();
        d.setAgentId(agentId);
        d.setTokenHash(apiKeyService.hashKey(token));
        d.setLabel(label == null || label.isBlank() ? "Forwarder device" : label.trim());
        AgentDevice saved = repo.save(d);
        log.info("[AgentDevice] issued device {} for agent {}", saved.getId(), agentId);
        return new Issued(saved, token);
    }

    public List<AgentDevice> list(UUID agentId) {
        return repo.findByAgentIdOrderByCreatedAtDesc(agentId);
    }

    @Transactional
    public void revoke(UUID deviceId, UUID expectedAgentId) {
        AgentDevice d = repo.findById(deviceId)
                .orElseThrow(() -> new java.util.NoSuchElementException("device not found: " + deviceId));
        if (expectedAgentId != null && !expectedAgentId.equals(d.getAgentId())) {
            throw new org.springframework.security.access.AccessDeniedException("not your device");
        }
        if (!d.isRevoked()) {
            d.setRevoked(true);
            repo.save(d);
            log.info("[AgentDevice] revoked device {} (agent {})", deviceId, d.getAgentId());
        }
    }

    /** Authenticate an inbound X-Agent-Token. On success, bumps last_seen_at. */
    @Transactional
    public Optional<AgentDevice> resolve(String plaintextToken) {
        if (plaintextToken == null || plaintextToken.isBlank()) return Optional.empty();
        return repo.findByTokenHash(apiKeyService.hashKey(plaintextToken.trim()))
                .filter(d -> !d.isRevoked())
                .map(d -> {
                    d.setLastSeenAt(java.time.LocalDateTime.now());
                    return repo.save(d);
                });
    }
}
