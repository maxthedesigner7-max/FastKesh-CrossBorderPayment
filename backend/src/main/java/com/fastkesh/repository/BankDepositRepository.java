package com.fastkesh.repository;

import com.fastkesh.entity.BankDeposit;
import com.fastkesh.entity.DepositStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface BankDepositRepository extends JpaRepository<BankDeposit, UUID> {

    /** SELECT ... FOR UPDATE — serialises approve / reject / complete on one row. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select x from BankDeposit x where x.id = :id")
    java.util.Optional<BankDeposit> findAndLockById(UUID id);

    Optional<BankDeposit> findByBankTxnId(String bankTxnId);

    List<BankDeposit> findByStatus(DepositStatus status);

    List<BankDeposit> findByAgentReferenceAndStatus(String agentReference, DepositStatus status);

    List<BankDeposit> findByMatchedAgentIdOrderByCreatedAtDesc(UUID matchedAgentId);

    List<BankDeposit> findByCreatedAtBetweenOrderByCreatedAtAsc(java.time.LocalDateTime from, java.time.LocalDateTime to);
}
