package com.fastkesh.repository;

import com.fastkesh.entity.InterestRateHistory;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface InterestRateHistoryRepository extends JpaRepository<InterestRateHistory, UUID> {
    List<InterestRateHistory> findByEntityTypeAndEntityIdOrderByCreatedAtDesc(String entityType, UUID entityId);
}
