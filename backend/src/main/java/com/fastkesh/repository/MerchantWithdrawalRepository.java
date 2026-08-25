package com.fastkesh.repository;

import com.fastkesh.entity.MerchantWithdrawal;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.UUID;

@Repository
public interface MerchantWithdrawalRepository extends JpaRepository<MerchantWithdrawal, UUID> {
    boolean existsByExternalId(String externalId);
    java.util.List<MerchantWithdrawal> findByMerchantId(UUID merchantId);
    java.util.List<MerchantWithdrawal> findByAssignedAgentId(UUID assignedAgentId);
}
