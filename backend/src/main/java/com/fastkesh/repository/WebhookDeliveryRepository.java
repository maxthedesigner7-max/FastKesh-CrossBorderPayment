package com.fastkesh.repository;

import com.fastkesh.entity.WebhookDelivery;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;

public interface WebhookDeliveryRepository extends JpaRepository<WebhookDelivery, String>, JpaSpecificationExecutor<WebhookDelivery> {
    List<WebhookDelivery> findByMerchantIdOrderByCreatedAtDesc(String merchantId);
    List<WebhookDelivery> findTop20ByMerchantIdOrderByCreatedAtDesc(String merchantId);
    List<WebhookDelivery> findByUrlContainingIgnoreCaseOrPayloadContainingIgnoreCase(String url, String payload);

    @Query("SELECT d FROM WebhookDelivery d WHERE d.status = 'RETRYING' AND d.nextRetryAt <= :now")
    List<WebhookDelivery> findPendingRetries(@Param("now") LocalDateTime now);

    @Query("select d.status, count(d) from WebhookDelivery d group by d.status")
    List<Object[]> countByStatus();
}
