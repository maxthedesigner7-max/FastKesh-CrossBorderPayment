package com.fastkesh.controller.admin;

import com.fastkesh.observability.OpsMetrics;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

/**
 * One call the admin dashboard makes to render the "Ops health" panel:
 * match latency, unmatched-sighting backlog, settlement pipeline, hot-wallet
 * balance, and any threshold alerts. Raw meters live at {@code /actuator/metrics}.
 */
@RestController
@RequestMapping("/api/admin/observability")
@RequiredArgsConstructor
public class AdminObservabilityController {

    private final OpsMetrics opsMetrics;

    @GetMapping
    public Map<String, Object> snapshot() {
        return opsMetrics.snapshot();
    }
}
