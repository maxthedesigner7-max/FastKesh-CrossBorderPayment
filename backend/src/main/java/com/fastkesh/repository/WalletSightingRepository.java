package com.fastkesh.repository;

import com.fastkesh.entity.SightingStatus;
import com.fastkesh.entity.WalletSighting;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface WalletSightingRepository extends JpaRepository<WalletSighting, UUID> {

    /** Idempotency key — a re-posted SMS / duplicate callback resolves to the same row. */
    Optional<WalletSighting> findByProviderAndTrxId(String provider, String trxId);

    /** The 10s sweep: oldest unmatched first. */
    List<WalletSighting> findByStatusOrderBySightedAtAsc(SightingStatus status);

    /** Reverse match for a PENDING_MATCH transaction: unmatched sightings for its agent. */
    List<WalletSighting> findByStatusAndAgentId(SightingStatus status, UUID agentId);

    /** Bound the sweep to recent rows so it does not re-scan ancient unmatched noise. */
    List<WalletSighting> findByStatusAndSightedAtAfterOrderBySightedAtAsc(SightingStatus status, LocalDateTime after);

    /** Admin monitor feed. */
    List<WalletSighting> findTop200ByOrderBySightedAtDesc();

    List<WalletSighting> findTop200ByStatusOrderBySightedAtDesc(SightingStatus status);

    /** Observability gauges. */
    long countByStatus(SightingStatus status);

    Optional<WalletSighting> findFirstByStatusOrderBySightedAtAsc(SightingStatus status);

    /** Payment-rail status page: per-rail activity keyed on {@code source}. */
    long countBySourceAndSightedAtAfter(String source, LocalDateTime after);

    long countBySourceAndStatusAndSightedAtAfter(String source, SightingStatus status, LocalDateTime after);

    Optional<WalletSighting> findFirstBySourceOrderBySightedAtDesc(String source);
}
