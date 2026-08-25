package com.fastkesh.repository;

import com.fastkesh.entity.Merchant;
import com.fastkesh.entity.MerchantStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface MerchantRepository extends JpaRepository<Merchant, UUID> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select m from Merchant m where m.id = :id")
    Optional<Merchant> findAndLockById(UUID id);

    Optional<Merchant> findByContactEmailIgnoreCase(String email);

    Optional<Merchant> findByContactEmail(String email);

    Optional<Merchant> findByApiKey(String apiKey);

    Optional<Merchant> findByApiKeyHash(String apiKeyHash);

    List<Merchant> findByStatus(MerchantStatus status);

    boolean existsByContactEmail(String email);

    List<Merchant> findByBusinessNameContainingIgnoreCaseOrContactEmailContainingIgnoreCase(String name, String email);
}
