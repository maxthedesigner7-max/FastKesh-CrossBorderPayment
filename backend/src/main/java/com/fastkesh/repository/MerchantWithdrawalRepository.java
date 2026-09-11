package com.fastkesh.repository;

import com.fastkesh.entity.MerchantWithdrawal;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.UUID;

@Repository
public interface MerchantWithdrawalRepository extends JpaRepository<MerchantWithdrawal, UUID>, JpaSpecificationExecutor<MerchantWithdrawal> {

    /** SELECT ... FOR UPDATE — serialises approve / reject / complete on one row. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select x from MerchantWithdrawal x where x.id = :id")
    java.util.Optional<MerchantWithdrawal> findAndLockById(UUID id);

    boolean existsByExternalId(String externalId);
    java.util.List<MerchantWithdrawal> findByMerchantId(UUID merchantId);
    java.util.List<MerchantWithdrawal> findByAssignedAgentId(UUID assignedAgentId);

    java.util.List<MerchantWithdrawal> findByMerchantIdAndCreatedAtBetweenOrderByCreatedAtAsc(UUID merchantId, java.time.LocalDateTime from, java.time.LocalDateTime to);

    java.util.List<MerchantWithdrawal> findByAssignedAgentIdAndCreatedAtBetweenOrderByCreatedAtAsc(UUID agentId, java.time.LocalDateTime from, java.time.LocalDateTime to);

    /** [status, currency, count, sum(amount)] for the admin list summary. */
    @Query("select w.status, w.currency, count(w), coalesce(sum(w.amount), 0) from MerchantWithdrawal w group by w.status, w.currency")
    java.util.List<Object[]> summarizeByStatusAndCurrency();
}
