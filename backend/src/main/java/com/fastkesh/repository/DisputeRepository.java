package com.fastkesh.repository;

import com.fastkesh.entity.Dispute;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface DisputeRepository extends JpaRepository<Dispute, UUID> {
    List<Dispute> findByMerchantId(UUID merchantId);
    List<Dispute> findByTransactionId(UUID transactionId);
}
