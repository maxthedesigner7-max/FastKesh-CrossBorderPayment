package com.fastkesh.repository;

import com.fastkesh.entity.MerchantSettlementConfig;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.UUID;

@Repository
public interface MerchantSettlementConfigRepository extends JpaRepository<MerchantSettlementConfig, UUID> {
}
