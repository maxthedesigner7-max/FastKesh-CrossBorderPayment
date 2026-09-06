package com.fastkesh.repository;

import com.fastkesh.entity.Transaction;
import com.fastkesh.entity.TransactionState;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface TransactionRepository extends JpaRepository<Transaction, UUID> {

    Optional<Transaction> findByExternalId(String externalId);

    Optional<Transaction> findByPaymentPageToken(String token);

    List<Transaction> findByMerchantIdOrderByCreatedAtDesc(UUID merchantId);

    List<Transaction> findByAssignedAgentIdAndState(UUID agentId, TransactionState state);

    List<Transaction> findByAssignedAgentIdAndStateIn(UUID agentId, Collection<TransactionState> states);

    List<Transaction> findByStateInAndExpiresAtBefore(Collection<TransactionState> states, LocalDateTime now);

    List<Transaction> findTop5ByOrderByCreatedAtDesc();

    List<Transaction> findByStateAndExpiresAtBefore(TransactionState state, LocalDateTime now);

    Optional<Transaction> findByCustomerTrxId(String customerTrxId);

    Optional<Transaction> findByProviderReference(String providerReference);

    List<Transaction> findByAssignedAgentIdAndCustomerTrxId(UUID agentId, String customerTrxId);

    long countByMerchantId(UUID merchantId);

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
}
