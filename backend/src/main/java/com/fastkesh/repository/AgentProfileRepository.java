package com.fastkesh.repository;

import com.fastkesh.entity.AgentProfile;
import com.fastkesh.entity.AgentStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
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

    /**
     * Active agents holding at least {@code minBalance} in {@code currency}, most float
     * first — an account's balance is the running total on its latest ledger entry.
     * One query, instead of loading every agent and reading each balance in turn.
     */
    @Query(value = """
            SELECT a.id FROM agent_profiles a
              JOIN LATERAL (SELECT e.balance_after
                              FROM ledger_entries e
                             WHERE e.account_id = a.id::text AND e.currency = :currency
                          ORDER BY e.created_at DESC, e.seq DESC
                             LIMIT 1) bal ON TRUE
             WHERE a.status = 'ACTIVE' AND bal.balance_after >= :minBalance
          ORDER BY bal.balance_after DESC
             LIMIT :maxRows
            """, nativeQuery = true)
    List<UUID> findActiveWithFloat(@Param("currency") String currency,
                                   @Param("minBalance") java.math.BigDecimal minBalance,
                                   @Param("maxRows") int maxRows);

    /** Total float held across all agents in one currency. */
    @Query(value = """
            SELECT COALESCE(SUM(bal.balance_after), 0) FROM agent_profiles a
              JOIN LATERAL (SELECT e.balance_after
                              FROM ledger_entries e
                             WHERE e.account_id = a.id::text AND e.currency = :currency
                          ORDER BY e.created_at DESC, e.seq DESC
                             LIMIT 1) bal ON TRUE
            """, nativeQuery = true)
    java.math.BigDecimal sumFloat(@Param("currency") String currency);
}
