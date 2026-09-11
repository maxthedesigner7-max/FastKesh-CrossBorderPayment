package com.fastkesh.controller.admin;

import com.fastkesh.dto.response.PageResponse;
import com.fastkesh.entity.SightingStatus;
import com.fastkesh.entity.WalletSighting;
import com.fastkesh.repository.AgentProfileRepository;
import com.fastkesh.repository.WalletSightingRepository;
import com.fastkesh.util.Paging;
import com.fastkesh.util.Specs;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Sort;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * AdminSightingController — a read window on the wallet_sightings log so an
 * operator can watch what every rail is reporting and how it matched.
 */
@RestController
@RequestMapping("/api/admin/sightings")
@RequiredArgsConstructor
public class AdminSightingController {

    private final WalletSightingRepository sightingRepo;
    private final AgentProfileRepository agentRepo;

    /** Newest first (it used to stop at the latest 200). {@code q}: trx id or provider. */
    @GetMapping
    public PageResponse<Map<String, Object>> list(@RequestParam(required = false) String status,
                                                  @RequestParam(required = false) Integer page,
                                                  @RequestParam(required = false) Integer size,
                                                  @RequestParam(required = false) String q) {
        var spec = Specs.<WalletSighting>all(
                Specs.eq("status", Paging.parseEnum(SightingStatus.class, status, "status")),
                Specs.search(q, "trxId", "provider", "sender"));
        Page<WalletSighting> rows = sightingRepo.findAll(spec,
                Paging.of(page, size, Sort.by(Sort.Direction.DESC, "sightedAt")));

        // Names for the agents on this page only — not the whole agent table.
        Map<UUID, String> agentNames = agentRepo.findAllById(rows.getContent().stream()
                        .map(WalletSighting::getAgentId).filter(java.util.Objects::nonNull).distinct().toList())
                .stream().collect(Collectors.toMap(a -> a.getId(), a -> a.getFullName(), (a, b) -> a));

        return PageResponse.of(rows, s -> {
            Map<String, Object> m = new HashMap<>();
            m.put("id", s.getId());
            m.put("source", s.getSource());
            m.put("provider", s.getProvider());
            m.put("agentId", s.getAgentId());
            m.put("agentName", s.getAgentId() != null ? agentNames.get(s.getAgentId()) : null);
            m.put("trxId", s.getTrxId());
            m.put("amount", s.getAmount());
            m.put("currency", s.getCurrency());
            m.put("status", s.getStatus());
            m.put("matchedTransactionId", s.getMatchedTransactionId());
            m.put("sightedAt", s.getSightedAt());
            m.put("matchedAt", s.getMatchedAt());
            return m;
        }, null);
    }

    @GetMapping("/stats")
    public Map<String, Object> stats() {
        LocalDateTime dayAgo = LocalDateTime.now().minusDays(1);
        List<WalletSighting> recent = sightingRepo.findByStatusAndSightedAtAfterOrderBySightedAtAsc(
                SightingStatus.UNMATCHED, dayAgo);
        return Map.of(
                "unmatched", recent.size(),
                "unmatchedOldestMinutes", recent.isEmpty() ? 0
                        : java.time.Duration.between(recent.get(0).getSightedAt(), LocalDateTime.now()).toMinutes());
    }
}
