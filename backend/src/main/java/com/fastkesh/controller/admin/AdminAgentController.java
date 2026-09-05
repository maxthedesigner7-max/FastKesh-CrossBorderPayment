package com.fastkesh.controller.admin;

import com.fastkesh.entity.AgentProfile;
import com.fastkesh.entity.AgentStatus;
import com.fastkesh.service.AgentService;
import com.fastkesh.service.LedgerService;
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
 */
@SuppressWarnings("all")
@RestController
@RequestMapping("/api/admin/agents")
public class AdminAgentController {

    private final AgentService agentService;
    private final LedgerService ledgerService;

    public AdminAgentController(AgentService agentService, LedgerService ledgerService) {
        this.agentService = agentService;
        this.ledgerService = ledgerService;
    }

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
        try {
            AgentProfile agent = agentService.findById(id);
            BigDecimal floatBalance = agentService.getFloatBalance(id);
            return ResponseEntity.ok(Map.of(
                    "agent", agent,
                    "floatBalanceUsd", floatBalance
            ));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping
    public ResponseEntity<?> createAgent(@RequestBody AgentProfile agent) {
        try {
            return ResponseEntity.status(HttpStatus.CREATED).body(agentService.createAgent(agent));
        } catch (IllegalStateException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> updateAgent(@PathVariable UUID id, @RequestBody AgentProfile updates) {
        try {
            return ResponseEntity.ok(agentService.updateAgent(id, updates));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/{id}/activate")
    public ResponseEntity<?> activateAgent(@PathVariable UUID id) {
        return ResponseEntity.ok(agentService.activateAgent(id));
    }

    @PostMapping("/{id}/reset-password")
    public ResponseEntity<?> resetPassword(@PathVariable UUID id) {
        String tempPassword = agentService.resetPortalPassword(id);
        return ResponseEntity.ok(Map.of(
                "message", "Temporary password issued — relay it to the agent securely.",
                "tempPassword", tempPassword
        ));
    }

    @PostMapping("/{id}/suspend")
    public ResponseEntity<?> suspendAgent(@PathVariable UUID id) {
        AgentProfile agent = agentService.findById(id);
        agent.setStatus(AgentStatus.SUSPENDED);
        return ResponseEntity.ok(agentService.updateAgent(id, agent));
    }

    @GetMapping("/{id}/ledger")
    public ResponseEntity<?> getAgentLedger(@PathVariable UUID id,
                                             @RequestParam(defaultValue = "USD") String currency) {
        return ResponseEntity.ok(ledgerService.getEntriesForAccount(id.toString(), currency));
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
