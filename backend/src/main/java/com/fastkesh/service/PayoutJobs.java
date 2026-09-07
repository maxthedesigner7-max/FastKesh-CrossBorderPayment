package com.fastkesh.service;

import com.fastkesh.entity.PayoutRequest;
import com.fastkesh.entity.PayoutStatus;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * Drives APPROVED payouts onto the chain and polls SUBMITTED ones to completion.
 * Separate bean so each per-row call crosses the proxy and gets its own
 * transaction — one bad payout does not stall the batch.
 */
@Component
@RequiredArgsConstructor
public class PayoutJobs {

    private static final Logger log = LoggerFactory.getLogger(PayoutJobs.class);

    private final PayoutService payoutService;

    @Scheduled(fixedDelay = 15_000)
    public void broadcastApproved() {
        // In manual-settlement mode the operator pays out from their own wallet
        // and records it via the admin panel — leave APPROVED payouts alone.
        if (payoutService.isManualSettlement()) return;
        for (PayoutRequest pr : payoutService.byStatus(PayoutStatus.APPROVED)) {
            try {
                payoutService.broadcast(pr.getId());
            } catch (RuntimeException e) {
                log.warn("[PayoutJobs] broadcast {} failed: {}", pr.getId(), e.getMessage());
            }
        }
    }

    @Scheduled(fixedDelay = 20_000)
    public void confirmSubmitted() {
        for (PayoutRequest pr : payoutService.byStatus(PayoutStatus.SUBMITTED)) {
            try {
                payoutService.confirm(pr.getId());
            } catch (RuntimeException e) {
                log.warn("[PayoutJobs] confirm {} failed: {}", pr.getId(), e.getMessage());
            }
        }
    }
}
