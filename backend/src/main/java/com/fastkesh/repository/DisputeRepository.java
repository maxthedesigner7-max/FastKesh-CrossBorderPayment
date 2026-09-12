package com.fastkesh.repository;

import com.fastkesh.entity.Dispute;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface DisputeRepository extends JpaRepository<Dispute, UUID>, JpaSpecificationExecutor<Dispute> {
    List<Dispute> findByMerchantId(UUID merchantId);
    List<Dispute> findByTransactionId(UUID transactionId);

    @org.springframework.data.jpa.repository.Query("select d.status, count(d) from Dispute d group by d.status")
    java.util.List<Object[]> countByStatus();

    @org.springframework.data.jpa.repository.Query("select d.status, count(d) from Dispute d where d.merchantId = :merchantId group by d.status")
    java.util.List<Object[]> countByStatusForMerchant(@org.springframework.data.repository.query.Param("merchantId") UUID merchantId);
}
