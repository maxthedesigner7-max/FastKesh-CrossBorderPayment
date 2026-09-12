package com.fastkesh.repository;

import com.fastkesh.entity.LedgerEntry;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface LedgerEntryRepository extends JpaRepository<LedgerEntry, UUID>, JpaSpecificationExecutor<LedgerEntry> {

    List<LedgerEntry> findByTransactionIdOrderByCreatedAtAsc(UUID transactionId);

    /** Newest first; {@code seq} breaks created_at ties in insertion order. */
    List<LedgerEntry> findByAccountIdAndCurrencyOrderByCreatedAtDescSeqDesc(String accountId, String currency);

    /** The latest entry — its {@code balance_after} is the account's balance. */
    Optional<LedgerEntry> findTopByAccountIdAndCurrencyOrderByCreatedAtDescSeqDesc(String accountId, String currency);

    /** Entries a money movement tagged with its reference (e.g. {@code merchant-withdrawal:<id>}). */
    List<LedgerEntry> findByReferenceOrderByCreatedAtAscSeqAsc(String reference);

    boolean existsByReference(String reference);

    /** Sum of credits to an account whose description contains {@code text} (e.g. commission earnings). */
    @Query("SELECT COALESCE(SUM(e.amount), 0) FROM LedgerEntry e WHERE e.accountId = :accountId "
            + "AND e.currency = :currency AND e.entryType = com.fastkesh.entity.LedgerEntryType.CREDIT "
            + "AND e.description LIKE CONCAT('%', :text, '%')")
    java.math.BigDecimal sumCreditsMatching(@Param("accountId") String accountId,
                                            @Param("currency") String currency,
                                            @Param("text") String text);

    /** Same, bounded to entries posted after {@code since} (today's / this week's commission). */
    @Query("SELECT COALESCE(SUM(e.amount), 0) FROM LedgerEntry e WHERE e.accountId = :accountId "
            + "AND e.currency = :currency AND e.entryType = com.fastkesh.entity.LedgerEntryType.CREDIT "
            + "AND e.description LIKE CONCAT('%', :text, '%') AND e.createdAt > :since")
    java.math.BigDecimal sumCreditsMatchingSince(@Param("accountId") String accountId,
                                                 @Param("currency") String currency,
                                                 @Param("text") String text,
                                                 @Param("since") java.time.LocalDateTime since);

    org.springframework.data.domain.Page<LedgerEntry> findByAccountIdAndCurrency(String accountId, String currency,
                                                                                  org.springframework.data.domain.Pageable pageable);

    List<LedgerEntry> findByAccountIdAndCreatedAtBetweenOrderByCreatedAtAscSeqAsc(String accountId, java.time.LocalDateTime from, java.time.LocalDateTime to);

    /** Per transaction, what an account was credited (the merchant's net for a payment). Rows: [transactionId, sum]. */
    @Query("SELECT e.transactionId, SUM(e.amount) FROM LedgerEntry e WHERE e.accountId = :accountId "
            + "AND e.entryType = com.fastkesh.entity.LedgerEntryType.CREDIT AND e.transactionId IN :txnIds "
            + "GROUP BY e.transactionId")
    List<Object[]> sumCreditsByTransaction(@Param("accountId") String accountId, @Param("txnIds") java.util.Collection<UUID> txnIds);

    @Query("SELECT COUNT(e) FROM LedgerEntry e WHERE e.transactionId = :txnId")
    int countByTransactionId(@Param("txnId") UUID transactionId);
}
