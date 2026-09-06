package com.fastkesh.controller.admin;

import com.fastkesh.dto.response.CredentialResetResponse;
import com.fastkesh.entity.AgentDevice;
import com.fastkesh.entity.AgentProfile;
import com.fastkesh.entity.AgentStatus;
import com.fastkesh.service.AgentDeviceService;
import com.fastkesh.service.AgentService;
import com.fastkesh.service.LedgerService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * Admin Agent Controller — full CRUD for managing agents and float accounts.
 * Not-found / validation errors propagate to {@code GlobalExceptionHandler}.
 */
@RestController
@RequestMapping("/api/admin/agents")
@RequiredArgsConstructor
public class AdminAgentController {

    private final AgentService agentService;
    private final LedgerService ledgerService;
    private final AgentDeviceService agentDeviceService;

    @GetMapping
    public ResponseEntity<?> listAgents() {
        List<AgentProfile> agents = agentService.findAll();
        List<Map<String, Object>> response = agents.stream().map(agent -> {
            BigDecimal balance = agentService.getFloatBalance(agent.getId());
            return Map.of(
                "agent", agent,
                "currentBalance", balance
            );
        }).collect(Collectors.toList());
        return ResponseEntity.ok(response);
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getAgent(@PathVariable UUID id) {
        AgentProfile agent = agentService.findById(id);
        BigDecimal floatBalance = agentService.getFloatBalance(id);
        return ResponseEntity.ok(Map.of(
                "agent", agent,
                "floatBalanceUsd", floatBalance
        ));
    }

    @PostMapping
    public ResponseEntity<?> createAgent(@RequestBody AgentProfile agent) {
        return ResponseEntity.status(HttpStatus.CREATED).body(agentService.createAgent(agent));
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> updateAgent(@PathVariable UUID id, @RequestBody AgentProfile updates) {
        return ResponseEntity.ok(agentService.updateAgent(id, updates));
    }

    @PostMapping("/{id}/activate")
    public ResponseEntity<?> activateAgent(@PathVariable UUID id) {
        return ResponseEntity.ok(agentService.activateAgent(id));
    }

    @PostMapping("/{id}/reset-password")
    public ResponseEntity<CredentialResetResponse> resetPassword(@PathVariable UUID id) {
        return ResponseEntity.ok(CredentialResetResponse.of(agentService.resetPortalPassword(id)));
    }

    @PostMapping("/{id}/suspend")
    public ResponseEntity<?> suspendAgent(@PathVariable UUID id) {
        return ResponseEntity.ok(agentService.suspendAgent(id));
    }

    @GetMapping("/{id}/ledger")
    public ResponseEntity<?> getAgentLedger(@PathVariable UUID id,
                                             @RequestParam(defaultValue = "USD") String currency) {
        return ResponseEntity.ok(ledgerService.getEntriesForAccount(id.toString(), currency));
    }

    /** SMS-forwarder devices registered for this agent (token hashes never exposed). */
    @GetMapping("/{id}/devices")
    public ResponseEntity<?> listDevices(@PathVariable UUID id) {
        List<Map<String, Object>> out = agentDeviceService.list(id).stream().map(d -> {
            Map<String, Object> m = new java.util.HashMap<>();
            m.put("id", d.getId());
            m.put("label", d.getLabel());
            m.put("revoked", d.isRevoked());
            m.put("lastSeenAt", d.getLastSeenAt() == null ? null : d.getLastSeenAt().toString());
            m.put("createdAt", d.getCreatedAt() == null ? null : d.getCreatedAt().toString());
            return m;
        }).collect(Collectors.toList());
        return ResponseEntity.ok(out);
    }

    @PostMapping("/{id}/devices/{deviceId}/revoke")
    public ResponseEntity<?> revokeDevice(@PathVariable UUID id, @PathVariable UUID deviceId) {
        agentDeviceService.revoke(deviceId, id);
        return ResponseEntity.ok(Map.of("revoked", true));
    }

    @GetMapping("/stats")
    public ResponseEntity<?> getStats() {
        List<AgentProfile> agents = agentService.findAll();
        long total = agents.size();
        long active = agents.stream().filter(a -> a.getStatus() == AgentStatus.ACTIVE).count();
        long pending = agents.stream().filter(a -> a.getStatus() == AgentStatus.PENDING).count();
        long suspended = agents.stream().filter(a -> a.getStatus() == AgentStatus.SUSPENDED).count();
        
        BigDecimal totalFloat = agents.stream()
            .map(a -> agentService.getFloatBalance(a.getId()))
            .reduce(BigDecimal.ZERO, BigDecimal::add);

        return ResponseEntity.ok(Map.of(
                "total", total, 
                "active", active, 
                "pending", pending, 
                "suspended", suspended,
                "totalFloatBalance", totalFloat
        ));
    }
}
