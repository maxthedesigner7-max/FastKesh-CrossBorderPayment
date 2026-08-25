package com.fastkesh.repository;

import com.fastkesh.entity.UserSession;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface UserSessionRepository extends JpaRepository<UserSession, UUID> {
    List<UserSession> findByUserEmailAndRevokedFalseOrderByLastActiveAtDesc(String userEmail);
    List<UserSession> findByUserEmailAndIpAddressAndUserAgentAndRevokedFalse(String userEmail, String ipAddress, String userAgent);
    Optional<UserSession> findByTokenHash(String tokenHash);
    long deleteByRevokedTrue();
    long deleteByRevokedTrueAndLastActiveAtBefore(java.time.LocalDateTime cutoff);
}
