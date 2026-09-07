package com.fastkesh.service;

import com.fastkesh.entity.AgentProfile;
import com.fastkesh.entity.AgentStatus;
import com.fastkesh.repository.AgentProfileRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

/**
 * AgentMatchingService — Finds the best available agent for a transaction.
 *
 * Algorithm (cache-first liquidity check):
 *   1. Find ACTIVE agents that support the target currency.
 *   2. Filter agents whose float >= transaction USD amount (Redis-cached read).
 *   3. Prefer an agent whose SMS forwarder is alive (fresh heartbeat) — a stale
 *      agent can still take a payment, it just can't auto-confirm it.
 *   4. Then rank by success score, then by float (most liquidity first).
 */
@Service
public class AgentMatchingService {

    private static final Logger log = LoggerFactory.getLogger(AgentMatchingService.class);

    private final AgentProfileRepository agentRepo;
    private final LedgerService ledgerService;
    private final int heartbeatStaleMinutes;

    public AgentMatchingService(AgentProfileRepository agentRepo, LedgerService ledgerService,
                                @Value("${app.agents.heartbeat-stale-minutes:10}") int heartbeatStaleMinutes) {
        this.agentRepo = agentRepo;
        this.ledgerService = ledgerService;
        this.heartbeatStaleMinutes = heartbeatStaleMinutes;
    }

    /**
     * Find the best agent for a transaction.
     *
     * @param targetCurrency The local currency needed (primarily BDT)
     * @param usdAmount      The USD amount the agent must cover from their float
     * @return Optional<AgentProfile> — empty if no agent has sufficient float
     */
    public Optional<AgentProfile> findBestAgent(String targetCurrency, BigDecimal usdAmount) {
        log.info("[Matching] Finding agent for {} USD in {}", usdAmount, targetCurrency);

        List<AgentProfile> candidates = agentRepo
                .findByStatusAndSupportedCurrency(AgentStatus.ACTIVE, targetCurrency);

        if (candidates.isEmpty()) {
            log.warn("[Matching] No ACTIVE agents for currency: {}", targetCurrency);
            return Optional.empty();
        }

        Optional<AgentProfile> best = candidates.stream()
                .filter(agent -> hasEnoughFloat(agent, usdAmount))
                .sorted((a, b) -> {
                    // 1. Primary: a live SMS forwarder (fresh heartbeat) first.
                    int healthComp = Boolean.compare(hasFreshHeartbeat(b), hasFreshHeartbeat(a));
                    if (healthComp != 0) return healthComp;

                    // 2. Success Score (High to Low)
                    BigDecimal scoreA = a.getSuccessScore() != null ? a.getSuccessScore() : BigDecimal.ONE;
                    BigDecimal scoreB = b.getSuccessScore() != null ? b.getSuccessScore() : BigDecimal.ONE;
                    int scoreComp = scoreB.compareTo(scoreA);
                    if (scoreComp != 0) return scoreComp;

                    // 3. Float Balance (High to Low)
                    return getFloatBalance(b).compareTo(getFloatBalance(a));
                })
                .findFirst();

        if (best.isPresent()) {
            AgentProfile a = best.get();
            log.info("[Matching] Selected agent: {} (float={} heartbeat={})",
                    a.getFullName(), getFloatBalance(a), hasFreshHeartbeat(a) ? "fresh" : "STALE");
        } else {
            log.warn("[Matching] No agent has sufficient float for {} USD", usdAmount);
        }

        return best;
    }

    private boolean hasFreshHeartbeat(AgentProfile agent) {
        LocalDateTime hb = agent.getLastHeartbeat();
        return hb != null && hb.isAfter(LocalDateTime.now().minusMinutes(heartbeatStaleMinutes));
    }

    private boolean hasEnoughFloat(AgentProfile agent, BigDecimal required) {
        BigDecimal float_ = getFloatBalance(agent);
        boolean sufficient = float_.compareTo(required) >= 0;
        log.debug("   Agent {} float={} required={} {}",
                agent.getFullName(), float_, required, sufficient ? "OK" : "INSUFFICIENT");
        return sufficient;
    }

    private BigDecimal getFloatBalance(AgentProfile agent) {
        return ledgerService.getCurrentBalance(agent.getId().toString(), "USD");
    }
}
