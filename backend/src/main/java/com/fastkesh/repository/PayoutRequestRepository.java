package com.fastkesh.repository;

import com.fastkesh.entity.PayoutRequest;
import com.fastkesh.entity.PayoutStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface PayoutRequestRepository extends JpaRepository<PayoutRequest, UUID>, JpaSpecificationExecutor<PayoutRequest> {

    /**
     * SELECT ... FOR UPDATE. Every status change goes through this, so an admin
     * reject and the broadcast job (or two app instances' jobs) queue up on the row
     * and the second one sees what the first did — a payout is never both sent and
     * refunded, or sent twice.
     */
    @org.springframework.data.jpa.repository.Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
    @org.springframework.data.jpa.repository.Query("select p from PayoutRequest p where p.id = :id")
    Optional<PayoutRequest> findAndLockById(UUID id);

    Optional<PayoutRequest> findByMerchantIdAndIdempotencyKey(UUID merchantId, String idempotencyKey);

    /** USD auto-approved for a merchant since {@code since} and not undone (rejected / failed). */
    @org.springframework.data.jpa.repository.Query(
        "SELECT COALESCE(SUM(p.amountUsd), 0) FROM PayoutRequest p WHERE p.merchantId = :merchantId " +
        "AND p.approvedBy = 'auto' AND p.status IN ('APPROVED','SUBMITTED','CONFIRMED') AND p.createdAt > :since")
    BigDecimal sumAutoApprovedSince(UUID merchantId, java.time.LocalDateTime since);

    List<PayoutRequest> findByMerchantIdOrderByCreatedAtDesc(UUID merchantId);

    List<PayoutRequest> findByMerchantIdAndCreatedAtBetweenOrderByCreatedAtAsc(UUID merchantId, java.time.LocalDateTime from, java.time.LocalDateTime to);

    List<PayoutRequest> findByStatus(PayoutStatus status);

    List<PayoutRequest> findByStatusOrderByCreatedAtAsc(PayoutStatus status);

    List<PayoutRequest> findByStatusInOrderByCreatedAtDesc(Collection<PayoutStatus> statuses);

    /** Sum of everything still in flight for a merchant — used to compute reserved balance. */
    @org.springframework.data.jpa.repository.Query(
        "SELECT COALESCE(SUM(p.amountUsd), 0) FROM PayoutRequest p " +
        "WHERE p.merchantId = :merchantId AND p.status IN ('REQUESTED','APPROVED','SUBMITTED')")
    BigDecimal reservedForMerchant(UUID merchantId);

    // ── Observability ───────────────────────────────────────────────────────

    long countByStatus(PayoutStatus status);

    long countByStatusInAndUpdatedAtAfter(Collection<PayoutStatus> statuses, java.time.LocalDateTime after);

    /** USDT already broadcast and awaiting confirmation — the platform's live on-chain exposure. */
    @org.springframework.data.jpa.repository.Query(
        "SELECT COALESCE(SUM(p.amountToken), 0) FROM PayoutRequest p WHERE p.status = 'SUBMITTED'")
    BigDecimal inFlightTokenAmount();

    @org.springframework.data.jpa.repository.Query("select p.status, count(p) from PayoutRequest p group by p.status")
    List<Object[]> countGroupedByStatus();
}
