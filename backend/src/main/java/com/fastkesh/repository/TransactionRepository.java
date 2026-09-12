package com.fastkesh.repository;

import com.fastkesh.entity.Transaction;
import com.fastkesh.entity.TransactionState;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface TransactionRepository extends JpaRepository<Transaction, UUID>, JpaSpecificationExecutor<Transaction> {

    /**
     * SELECT ... FOR UPDATE. Every state transition that can lead to the atomic
     * swap goes through this, so two racing completers (matcher sweep, agent,
     * admin, provider callback) serialise on the row and the loser sees COMPLETED.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select t from Transaction t where t.id = :id")
    Optional<Transaction> findAndLockById(UUID id);

    Optional<Transaction> findByExternalId(String externalId);

    Optional<Transaction> findByPaymentPageToken(String token);

    List<Transaction> findByMerchantIdOrderByCreatedAtDesc(UUID merchantId);

    List<Transaction> findByAssignedAgentIdAndState(UUID agentId, TransactionState state);

    List<Transaction> findByAssignedAgentIdAndStateIn(UUID agentId, Collection<TransactionState> states);

    List<Transaction> findByStateInAndExpiresAtBefore(Collection<TransactionState> states, LocalDateTime now);

    List<Transaction> findTop5ByOrderByCreatedAtDesc();

    /** Ids only, so the expiry job's per-row locked re-read loads fresh state rather than a cached copy. */
    @Query("select t.id from Transaction t where t.state = :state and t.expiresAt < :now")
    List<UUID> findIdsByStateAndExpiresAtBefore(TransactionState state, LocalDateTime now);

    Optional<Transaction> findByCustomerTrxId(String customerTrxId);

    Optional<Transaction> findByProviderReference(String providerReference);

    List<Transaction> findByAssignedAgentIdAndCustomerTrxId(UUID agentId, String customerTrxId);

    long countByMerchantId(UUID merchantId);

    long countByMerchantIdAndState(UUID merchantId, TransactionState state);

    long countByAssignedAgentIdAndCreatedAtAfter(UUID agentId, LocalDateTime after);

    List<Transaction> findTop5ByAssignedAgentIdOrderByCreatedAtDesc(UUID agentId);

    List<Transaction> findByExternalIdContainingIgnoreCase(String externalId);

    // ── Efficient queries for RiskService (avoids findAll() full scans) ──────
    long countByMerchantIdAndCreatedAtAfter(UUID merchantId, LocalDateTime after);

    long countByTargetCurrencyAndCreatedAtAfter(String targetCurrency, LocalDateTime after);

    // ── Time-windowed reads for dashboards / analytics (bounds the scan) ────
    List<Transaction> findByCreatedAtAfter(LocalDateTime after);

    List<Transaction> findByMerchantIdAndCreatedAtAfter(UUID merchantId, LocalDateTime after);

    /** Merchant event-pull feed: state changes since a cursor, oldest first, capped. */
    List<Transaction> findTop100ByMerchantIdAndUpdatedAtAfterOrderByUpdatedAtAsc(UUID merchantId, LocalDateTime after);

    // ── Efficient queries for AgentPortalController ───────────────────────────
    List<Transaction> findByAssignedAgentIdOrderByCreatedAtDesc(UUID agentId);

    // ── Statements (reports): bounded by a date range, oldest first ─────────
    List<Transaction> findByMerchantIdAndCreatedAtBetweenOrderByCreatedAtAsc(UUID merchantId, LocalDateTime from, LocalDateTime to);

    List<Transaction> findByAssignedAgentIdAndCreatedAtBetweenOrderByCreatedAtAsc(UUID agentId, LocalDateTime from, LocalDateTime to);

    List<Transaction> findByCreatedAtBetweenOrderByCreatedAtAsc(LocalDateTime from, LocalDateTime to);

    List<Transaction> findByStateAndCompletedAtBetweenOrderByCompletedAtAsc(TransactionState state, LocalDateTime from, LocalDateTime to);

    /** KPI rollup for the admin transactions list: [state, count, sum(usd), sum(local)]. */
    @Query("select t.state, count(t), coalesce(sum(t.usdAmount), 0), coalesce(sum(t.localAmount), 0) from Transaction t group by t.state")
    List<Object[]> summarizeByState();

    /** Same rollup for one merchant's payments. */
    @Query("select t.state, count(t), coalesce(sum(t.usdAmount), 0), coalesce(sum(t.localAmount), 0) "
            + "from Transaction t where t.merchantId = :merchantId group by t.state")
    List<Object[]> summarizeByStateForMerchant(UUID merchantId);

    /** Same rollup for the payments assigned to one agent. */
    @Query("select t.state, count(t), coalesce(sum(t.usdAmount), 0), coalesce(sum(t.localAmount), 0) "
            + "from Transaction t where t.assignedAgentId = :agentId group by t.state")
    List<Object[]> summarizeByStateForAgent(UUID agentId);

    /** Per target currency: [currency, count, sum(local)]. */
    @Query("select t.targetCurrency, count(t), coalesce(sum(t.localAmount), 0) from Transaction t group by t.targetCurrency")
    List<Object[]> corridorTotals();
}
