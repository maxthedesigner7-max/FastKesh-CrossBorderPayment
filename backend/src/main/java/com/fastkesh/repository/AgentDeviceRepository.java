package com.fastkesh.repository;

import com.fastkesh.entity.AgentDevice;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface AgentDeviceRepository extends JpaRepository<AgentDevice, UUID> {

    Optional<AgentDevice> findByTokenHash(String tokenHash);

    List<AgentDevice> findByAgentIdOrderByCreatedAtDesc(UUID agentId);

    long countByAgentIdAndRevokedFalse(UUID agentId);
}
