package com.fastkesh.repository;

import com.fastkesh.entity.MerchantCorridorRate;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface MerchantCorridorRateRepository extends JpaRepository<MerchantCorridorRate, UUID> {
    List<MerchantCorridorRate> findByMerchantId(UUID merchantId);
    Optional<MerchantCorridorRate> findByMerchantIdAndTargetCurrency(UUID merchantId, String targetCurrency);
}
