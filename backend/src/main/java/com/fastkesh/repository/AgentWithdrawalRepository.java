package com.fastkesh.repository;

import com.fastkesh.entity.AgentWithdrawal;
import com.fastkesh.entity.WithdrawalStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface AgentWithdrawalRepository extends JpaRepository<AgentWithdrawal, UUID>, JpaSpecificationExecutor<AgentWithdrawal> {

    /** SELECT ... FOR UPDATE — serialises approve / reject / complete on one row. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select x from AgentWithdrawal x where x.id = :id")
    java.util.Optional<AgentWithdrawal> findAndLockById(UUID id);

    List<AgentWithdrawal> findByAgentIdOrderByCreatedAtDesc(UUID agentId);
    List<AgentWithdrawal> findByStatusOrderByCreatedAtDesc(WithdrawalStatus status);

    /** [status, currency, count, sum(amount)] for the admin list summary. */
    @Query("select w.status, w.currency, count(w), coalesce(sum(w.amount), 0) from AgentWithdrawal w group by w.status, w.currency")
    List<Object[]> summarizeByStatusAndCurrency();

    /** Same rollup for one agent's own payout requests. */
    @Query("select w.status, w.currency, count(w), coalesce(sum(w.amount), 0) from AgentWithdrawal w "
            + "where w.agentId = :agentId group by w.status, w.currency")
    List<Object[]> summarizeByStatusAndCurrencyForAgent(@org.springframework.data.repository.query.Param("agentId") UUID agentId);
}
