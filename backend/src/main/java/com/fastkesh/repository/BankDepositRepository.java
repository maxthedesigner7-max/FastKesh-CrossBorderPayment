package com.fastkesh.repository;

import com.fastkesh.entity.BankDeposit;
import com.fastkesh.entity.DepositStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface BankDepositRepository extends JpaRepository<BankDeposit, UUID> {

    Optional<BankDeposit> findByBankTxnId(String bankTxnId);

    List<BankDeposit> findByStatus(DepositStatus status);

    List<BankDeposit> findByAgentReferenceAndStatus(String agentReference, DepositStatus status);

    List<BankDeposit> findByMatchedAgentIdOrderByCreatedAtDesc(UUID matchedAgentId);
}
