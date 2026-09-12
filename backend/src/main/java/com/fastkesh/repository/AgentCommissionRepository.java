package com.fastkesh.repository;

import com.fastkesh.entity.AgentCommission;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface AgentCommissionRepository extends JpaRepository<AgentCommission, UUID>,
        org.springframework.data.jpa.repository.JpaSpecificationExecutor<AgentCommission> {
    List<AgentCommission> findByAgentIdOrderByCreatedAtDesc(UUID agentId);

    /**
     * [sum(amount), count] for one agent — the earnings totals. A single row, but
     * declared as a list: Spring Data reads a bare {@code Object[]} return as the
     * list of rows, which hands back the row wrapped in another array.
     */
    @org.springframework.data.jpa.repository.Query("select coalesce(sum(c.amount), 0), count(c) from AgentCommission c where c.agentId = :agentId")
    List<Object[]> totalsForAgent(@org.springframework.data.repository.query.Param("agentId") UUID agentId);

    @org.springframework.data.jpa.repository.Query("select coalesce(sum(c.amount), 0) from AgentCommission c where c.agentId = :agentId and c.createdAt > :since")
    java.math.BigDecimal sumForAgentSince(@org.springframework.data.repository.query.Param("agentId") UUID agentId,
                                          @org.springframework.data.repository.query.Param("since") java.time.LocalDateTime since);

    List<AgentCommission> findByAgentIdAndCreatedAtBetweenOrderByCreatedAtAsc(UUID agentId, java.time.LocalDateTime from, java.time.LocalDateTime to);

    List<AgentCommission> findByCreatedAtBetween(java.time.LocalDateTime from, java.time.LocalDateTime to);
    List<AgentCommission> findByAgentIdAndStatus(UUID agentId, AgentCommission.CommissionStatus status);
}
