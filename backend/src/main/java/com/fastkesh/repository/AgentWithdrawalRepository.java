package com.fastkesh.repository;

import com.fastkesh.entity.AgentWithdrawal;
import com.fastkesh.entity.WithdrawalStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface AgentWithdrawalRepository extends JpaRepository<AgentWithdrawal, UUID> {
    List<AgentWithdrawal> findByAgentIdOrderByCreatedAtDesc(UUID agentId);
    List<AgentWithdrawal> findByStatusOrderByCreatedAtDesc(WithdrawalStatus status);
}
