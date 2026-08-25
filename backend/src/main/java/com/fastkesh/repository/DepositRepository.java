package com.fastkesh.repository;

import com.fastkesh.entity.Deposit;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface DepositRepository extends JpaRepository<Deposit, UUID> {
    Optional<Deposit> findByExternalId(String externalId);
    Optional<Deposit> findByBankTransactionId(String bankTransactionId);
}
