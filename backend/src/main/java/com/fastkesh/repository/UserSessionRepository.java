package com.fastkesh.repository;

import com.fastkesh.entity.UserSession;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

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

    /** Sign a user out everywhere: revoke every live session. Returns how many were live. */
    @Modifying
    @Transactional
    @Query("update UserSession s set s.revoked = true where lower(s.userEmail) = lower(:email) and s.revoked = false")
    int revokeAllForUser(@Param("email") String email);
}
