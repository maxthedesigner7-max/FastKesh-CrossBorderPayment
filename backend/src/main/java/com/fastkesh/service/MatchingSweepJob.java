package com.fastkesh.service;

import com.fastkesh.entity.SightingStatus;
import com.fastkesh.entity.WalletSighting;
import com.fastkesh.repository.WalletSightingRepository;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Retries matching for sightings that arrived before their transaction was ready
 * (or before the customer confirmed). Separate bean so each {@code ingestSighting}
 * call crosses the proxy and gets its own transaction — one bad row does not roll
 * back the batch.
 */
@Component
@RequiredArgsConstructor
public class MatchingSweepJob {

    private static final Logger log = LoggerFactory.getLogger(MatchingSweepJob.class);

    /** Don't keep re-scanning ancient unmatched noise. */
    private static final int LOOKBACK_HOURS = 6;

    private final WalletSightingRepository sightingRepo;
    private final MatchingEngine matchingEngine;

    @Scheduled(fixedDelay = 10_000)
    public void sweep() {
        List<WalletSighting> pending = sightingRepo.findByStatusAndSightedAtAfterOrderBySightedAtAsc(
                SightingStatus.UNMATCHED, LocalDateTime.now().minusHours(LOOKBACK_HOURS));
        if (pending.isEmpty()) return;

        int matched = 0;
        for (WalletSighting s : pending) {
            try {
                if (matchingEngine.ingestSighting(s.getId())) matched++;
            } catch (RuntimeException e) {
                log.warn("[MatchingSweep] sighting {} failed: {}", s.getId(), e.getMessage());
            }
        }
        if (matched > 0) {
            log.info("[MatchingSweep] matched {}/{} pending sightings", matched, pending.size());
        }
    }
}
