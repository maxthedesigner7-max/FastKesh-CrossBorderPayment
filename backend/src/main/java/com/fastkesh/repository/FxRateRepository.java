package com.fastkesh.repository;

import com.fastkesh.entity.FxRate;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface FxRateRepository extends JpaRepository<FxRate, UUID> {

    Optional<FxRate> findByCurrencyAndIsActiveTrue(String currency);

    List<FxRate> findByIsActiveTrue();
}
