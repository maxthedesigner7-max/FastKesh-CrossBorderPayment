package com.fastkesh.repository;

import com.fastkesh.entity.AgentProfile;
import com.fastkesh.entity.AgentStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface AgentProfileRepository extends JpaRepository<AgentProfile, UUID>, JpaSpecificationExecutor<AgentProfile> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select a from AgentProfile a where a.id = :id")
    Optional<AgentProfile> findAndLockById(UUID id);

    Optional<AgentProfile> findByEmailIgnoreCase(String email);


    Optional<AgentProfile> findByEmail(String email);

    Optional<AgentProfile> findByPhone(String phone);

    Optional<AgentProfile> findByUniqueReference(String uniqueReference);

    List<AgentProfile> findByStatusAndSupportedCurrency(AgentStatus status, String currency);

    List<AgentProfile> findByStatus(AgentStatus status);

    boolean existsByEmail(String email);

    List<AgentProfile> findByFullNameContainingIgnoreCaseOrUniqueReferenceContainingIgnoreCase(String name, String ref);

    @Query("select a.status, count(a) from AgentProfile a group by a.status")
    List<Object[]> countByStatus();
}
