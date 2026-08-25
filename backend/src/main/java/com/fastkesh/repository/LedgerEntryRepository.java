package com.fastkesh.repository;

import com.fastkesh.entity.LedgerEntry;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface LedgerEntryRepository extends JpaRepository<LedgerEntry, UUID> {

    List<LedgerEntry> findByTransactionIdOrderByCreatedAtAsc(UUID transactionId);

    List<LedgerEntry> findByAccountIdAndCurrencyOrderByCreatedAtDesc(String accountId, String currency);

    Optional<LedgerEntry> findTopByAccountIdAndCurrencyOrderByCreatedAtDesc(String accountId, String currency);

    @Query("SELECT COUNT(e) FROM LedgerEntry e WHERE e.transactionId = :txnId")
    int countByTransactionId(@Param("txnId") UUID transactionId);
}
