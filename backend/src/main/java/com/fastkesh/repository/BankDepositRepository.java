package com.fastkesh.repository;

import com.fastkesh.entity.BankDeposit;
import com.fastkesh.entity.DepositStatus;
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
public interface BankDepositRepository extends JpaRepository<BankDeposit, UUID>, JpaSpecificationExecutor<BankDeposit> {

    /** SELECT ... FOR UPDATE — serialises approve / reject / complete on one row. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select x from BankDeposit x where x.id = :id")
    java.util.Optional<BankDeposit> findAndLockById(UUID id);

    Optional<BankDeposit> findByBankTxnId(String bankTxnId);

    List<BankDeposit> findByStatus(DepositStatus status);

    List<BankDeposit> findByAgentReferenceAndStatus(String agentReference, DepositStatus status);

    List<BankDeposit> findByMatchedAgentIdOrderByCreatedAtDesc(UUID matchedAgentId);

    List<BankDeposit> findByCreatedAtBetweenOrderByCreatedAtAsc(java.time.LocalDateTime from, java.time.LocalDateTime to);

    /** [status, currency, count, sum(amount)] for the admin list summary. */
    @Query("select d.status, d.currency, count(d), coalesce(sum(d.amount), 0) from BankDeposit d group by d.status, d.currency")
    List<Object[]> summarizeByStatusAndCurrency();

    /** Same rollup for one agent's float top-ups. */
    @Query("select d.status, d.currency, count(d), coalesce(sum(d.amount), 0) from BankDeposit d "
            + "where d.matchedAgentId = :agentId group by d.status, d.currency")
    List<Object[]> summarizeByStatusAndCurrencyForAgent(@org.springframework.data.repository.query.Param("agentId") UUID agentId);
}
