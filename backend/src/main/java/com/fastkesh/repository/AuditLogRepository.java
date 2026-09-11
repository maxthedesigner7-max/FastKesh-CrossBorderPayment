package com.fastkesh.repository;

import com.fastkesh.entity.AuditLog;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface AuditLogRepository extends JpaRepository<AuditLog, UUID>, JpaSpecificationExecutor<AuditLog> {
    List<AuditLog> findTop100ByOrderByTimestampDesc();
    List<AuditLog> findByPerformerEmailOrderByTimestampDesc(String email);
    List<AuditLog> findAllByOrderByTimestampDesc();

    List<AuditLog> findByPerformerEmailContainingIgnoreCaseOrPerformerNameContainingIgnoreCaseOrDetailsContainingIgnoreCase(String email, String name, String details);

    long countByTimestampAfter(java.time.LocalDateTime after);

    @org.springframework.data.jpa.repository.Query("select count(distinct a.performerEmail) from AuditLog a")
    long countDistinctPerformers();
}
