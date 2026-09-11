package com.fastkesh.repository;

import com.fastkesh.entity.AgentCommission;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface AgentCommissionRepository extends JpaRepository<AgentCommission, UUID> {
    List<AgentCommission> findByAgentIdOrderByCreatedAtDesc(UUID agentId);

    List<AgentCommission> findByAgentIdAndCreatedAtBetweenOrderByCreatedAtAsc(UUID agentId, java.time.LocalDateTime from, java.time.LocalDateTime to);

    List<AgentCommission> findByCreatedAtBetween(java.time.LocalDateTime from, java.time.LocalDateTime to);
    List<AgentCommission> findByAgentIdAndStatus(UUID agentId, AgentCommission.CommissionStatus status);
}
