package com.fastkesh.repository;

import com.fastkesh.entity.RiskAlert;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface RiskAlertRepository extends JpaRepository<RiskAlert, UUID> {
    List<RiskAlert> findByStatus(RiskAlert.RiskStatus status);
    List<RiskAlert> findTop10ByOrderByCreatedAtDesc();
}
