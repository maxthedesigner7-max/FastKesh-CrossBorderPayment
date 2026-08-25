package com.fastkesh.task;

import com.fastkesh.repository.UserSessionRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

/**
 * SessionCleanupTask — Automatically purges revoked or expired sessions.
 * 
 * In a high-traffic environment, the UserSession table can grow quickly.
 * This task keeps the database lean by removing sessions that are no longer useful.
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class SessionCleanupTask {

    private final UserSessionRepository sessionRepo;

    /**
     * Purge revoked sessions older than 30 days.
     * Runs every 24 hours.
     */
    @Scheduled(cron = "0 0 2 * * *") // Every day at 2 AM
    @Transactional
    public void purgeOldSessions() {
        LocalDateTime cutoff = LocalDateTime.now().minusDays(30);
        long count = sessionRepo.deleteByRevokedTrueAndLastActiveAtBefore(cutoff);
        
        if (count > 0) {
            log.info("🧹 [Cleanup] Purged {} revoked sessions older than 30 days", count);
        }
    }

    /**
     * Purge all revoked sessions on system startup to keep it fresh during dev.
     */
    @Scheduled(initialDelay = 5000, fixedDelay = Long.MAX_VALUE)
    @Transactional
    public void startupCleanup() {
        long count = sessionRepo.deleteByRevokedTrue();
        if (count > 0) {
            log.info("🧹 [Cleanup] Startup purge: Removed {} revoked sessions", count);
        }
    }
}
