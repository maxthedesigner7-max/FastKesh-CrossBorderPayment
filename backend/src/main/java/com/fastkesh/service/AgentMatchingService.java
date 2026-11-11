package com.fastkesh.service;

import com.fastkesh.entity.AgentProfile;
import com.fastkesh.entity.AgentStatus;
import com.fastkesh.repository.AgentProfileRepository;
import com.fastkesh.repository.TransactionRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

/**
 * AgentMatchingService — picks the agent for a new payment and reserves the float
 * that payment needs.
 *
 * <p>An agent's USD float pays the merchant when the payment completes, so a
 * payment may only go to an agent whose float is not already promised to its
 * other open payments:
 * <pre>  available = ledger USD balance − USD held by the agent's open payments</pre>
 * The hold is the assignment itself ({@link TransactionRepository#FLOAT_HOLDING_STATES}),
 * so there is nothing to release: a payment stops holding float when it completes,
 * expires or is otherwise closed.
 *
 * <p>Ranking: a live SMS forwarder (fresh heartbeat) first — a stale agent can
 * still take a payment, it just can't auto-confirm it — then success score, then
 * the most available float.
 */
@Service
public class AgentMatchingService {

    private static final Logger log = LoggerFactory.getLogger(AgentMatchingService.class);

    private final AgentProfileRepository agentRepo;
    private final LedgerService ledgerService;
    private final TransactionRepository txnRepo;
    private final LedgerLocks locks;
    private final int heartbeatStaleMinutes;

    public AgentMatchingService(AgentProfileRepository agentRepo, LedgerService ledgerService,
                                TransactionRepository txnRepo, LedgerLocks locks,
                                @Value("${app.agents.heartbeat-stale-minutes:10}") int heartbeatStaleMinutes) {
        this.agentRepo = agentRepo;
        this.ledgerService = ledgerService;
        this.txnRepo = txnRepo;
        this.locks = locks;
        this.heartbeatStaleMinutes = heartbeatStaleMinutes;
    }

    /**
     * Choose the agent for a new payment of {@code usdAmount}. Runs inside the
     * transaction that records the assignment and holds the float-allocation lock
     * until that transaction ends, so two payments created at once cannot both be
     * promised the same float.
     *
     * @return the agent, or empty when no active agent has enough uncommitted float
     */
    @Transactional(propagation = Propagation.MANDATORY)
    public Optional<AgentProfile> reserveAgent(String targetCurrency, BigDecimal usdAmount) {
        log.info("[Matching] Finding agent for {} USD in {}", usdAmount, targetCurrency);
        locks.lockAgentFloatAllocation();

        List<AgentProfile> candidates = agentRepo.findByStatusAndSupportedCurrency(AgentStatus.ACTIVE, targetCurrency);
        if (candidates.isEmpty()) {
            log.warn("[Matching] No ACTIVE agents for currency: {}", targetCurrency);
            return Optional.empty();
        }

        // Rank on the fast cached balance; the chosen agent is confirmed against the ledger below.
        Map<UUID, BigDecimal> held = floatHeld(candidates);
        Map<UUID, BigDecimal> estimate = new HashMap<>();
        for (AgentProfile a : candidates) {
            estimate.put(a.getId(), ledgerService.getCurrentBalance(a.getId().toString(), "USD")
                    .subtract(held.getOrDefault(a.getId(), BigDecimal.ZERO)));
        }
        List<AgentProfile> ranked = candidates.stream()
                .filter(a -> estimate.get(a.getId()).compareTo(usdAmount) >= 0)
                .sorted(Comparator
                        .comparing((AgentProfile a) -> !hasFreshHeartbeat(a))   // fresh heartbeat first
                        .thenComparing(AgentMatchingService::score, Comparator.reverseOrder())
                        .thenComparing(a -> estimate.get(a.getId()), Comparator.reverseOrder()))
                .toList();

        for (AgentProfile a : ranked) {
            BigDecimal available = availableFloat(a.getId());
            if (available.compareTo(usdAmount) >= 0) {
                log.info("[Matching] Selected agent: {} (available float={} heartbeat={})",
                        a.getFullName(), available, hasFreshHeartbeat(a) ? "fresh" : "STALE");
                return Optional.of(a);
            }
            log.info("[Matching] {} has only {} USD uncommitted (the cached balance was stale) — trying the next agent",
                    a.getFullName(), available);
        }
        log.warn("[Matching] No agent has {} USD of uncommitted float in {}", usdAmount, targetCurrency);
        return Optional.empty();
    }

    /** USD float the agent can still promise: its ledger balance less what its open payments hold. */
    public BigDecimal availableFloat(UUID agentId) {
        return ledgerService.getLedgerBalance(agentId.toString(), "USD").subtract(txnRepo.floatHeldByAgent(agentId));
    }

    private Map<UUID, BigDecimal> floatHeld(List<AgentProfile> agents) {
        Map<UUID, BigDecimal> held = new HashMap<>();
        List<UUID> ids = agents.stream().map(AgentProfile::getId).toList();
        for (Object[] row : txnRepo.sumUsdByAgentsAndStateIn(ids, TransactionRepository.FLOAT_HOLDING_STATES)) {
            held.put((UUID) row[0], (BigDecimal) row[1]);
        }
        return held;
    }

    private static BigDecimal score(AgentProfile agent) {
        return agent.getSuccessScore() != null ? agent.getSuccessScore() : BigDecimal.ONE;
    }

    private boolean hasFreshHeartbeat(AgentProfile agent) {
        LocalDateTime hb = agent.getLastHeartbeat();
        return hb != null && hb.isAfter(LocalDateTime.now().minusMinutes(heartbeatStaleMinutes));
    }
}
