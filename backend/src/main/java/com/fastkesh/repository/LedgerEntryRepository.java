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

    /** Newest first; {@code seq} breaks created_at ties in insertion order. */
    List<LedgerEntry> findByAccountIdAndCurrencyOrderByCreatedAtDescSeqDesc(String accountId, String currency);

    /** The latest entry — its {@code balance_after} is the account's balance. */
    Optional<LedgerEntry> findTopByAccountIdAndCurrencyOrderByCreatedAtDescSeqDesc(String accountId, String currency);

    /** Entries a money movement tagged with its reference (e.g. {@code merchant-withdrawal:<id>}). */
    List<LedgerEntry> findByReferenceOrderByCreatedAtAscSeqAsc(String reference);

    boolean existsByReference(String reference);

    @Query("SELECT COUNT(e) FROM LedgerEntry e WHERE e.transactionId = :txnId")
    int countByTransactionId(@Param("txnId") UUID transactionId);
}
