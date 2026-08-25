package com.fastkesh.service;

import com.fastkesh.entity.AgentProfile;
import com.fastkesh.entity.AgentStatus;
import com.fastkesh.repository.AgentProfileRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

/**
 * AgentMatchingService — Finds the best available agent for a transaction.
 *
 * Algorithm (cache-first liquidity check):
 *   1. Find ACTIVE agents that support the target currency.
 *   2. For each agent, check float balance via Redis cache (fast path).
 *   3. Filter agents whose float >= transaction USD amount.
 *   4. Return agent with highest available float (most liquidity first).
 *
 * This check happens in milliseconds because balance reads hit Redis, not DB.
 */
@Service
public class AgentMatchingService {

    private static final Logger log = LoggerFactory.getLogger(AgentMatchingService.class);

    private final AgentProfileRepository agentRepo;
    private final LedgerService ledgerService;

    public AgentMatchingService(AgentProfileRepository agentRepo, LedgerService ledgerService) {
        this.agentRepo = agentRepo;
        this.ledgerService = ledgerService;
    }

    /**
     * Find the best agent for a transaction.
     *
     * @param targetCurrency The local currency needed (primarily BDT)
     * @param usdAmount      The USD amount the agent must cover from their float
     * @return Optional<AgentProfile> — empty if no agent has sufficient float
     */
    public Optional<AgentProfile> findBestAgent(String targetCurrency, BigDecimal usdAmount) {
        log.info("🎯 [Matching] Finding agent for {} USD in {}", usdAmount, targetCurrency);

        List<AgentProfile> candidates = agentRepo
                .findByStatusAndSupportedCurrency(AgentStatus.ACTIVE, targetCurrency);

        if (candidates.isEmpty()) {
            log.warn("⚠️  [Matching] No ACTIVE agents for currency: {}", targetCurrency);
            return Optional.empty();
        }

        Optional<AgentProfile> best = candidates.stream()
                .filter(agent -> hasEnoughFloat(agent, usdAmount))
                .sorted((a, b) -> {
                    // 1. Primary: Success Score (High to Low)
                    BigDecimal scoreA = a.getSuccessScore() != null ? a.getSuccessScore() : BigDecimal.ONE;
                    BigDecimal scoreB = b.getSuccessScore() != null ? b.getSuccessScore() : BigDecimal.ONE;
                    int scoreComp = scoreB.compareTo(scoreA);
                    if (scoreComp != 0) return scoreComp;
                    
                    // 2. Secondary: Float Balance (High to Low)
                    return getFloatBalance(b).compareTo(getFloatBalance(a));
                })
                .findFirst();

        if (best.isPresent()) {
            log.info("✅ [Matching] Selected agent: {} (float={})",
                    best.get().getFullName(), getFloatBalance(best.get()));
        } else {
            log.warn("❌ [Matching] No agent has sufficient float for {} USD", usdAmount);
        }

        return best;
    }

    private boolean hasEnoughFloat(AgentProfile agent, BigDecimal required) {
        BigDecimal float_ = getFloatBalance(agent);
        boolean sufficient = float_.compareTo(required) >= 0;
        log.debug("   💰 Agent {} float={} required={} → {}",
                agent.getFullName(), float_, required, sufficient ? "OK" : "INSUFFICIENT");
        return sufficient;
    }

    private BigDecimal getFloatBalance(AgentProfile agent) {
        return ledgerService.getCurrentBalance(agent.getId().toString(), "USD");
    }
}
