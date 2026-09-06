package com.fastkesh.controller.agent;

import com.fastkesh.entity.AgentDevice;
import com.fastkesh.entity.AgentProfile;
import com.fastkesh.repository.AgentProfileRepository;
import com.fastkesh.repository.SystemUserRepository;
import com.fastkesh.service.AgentDeviceService;
import com.fastkesh.service.AuditService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * Agent-portal management of SMS-forwarder device tokens. Auth: agent JWT
 * (`/api/agent/**` = ROLE_AGENT). The plaintext token is returned exactly once,
 * by POST; list/GET never expose it.
 */
@RestController
@RequestMapping("/api/agent/devices")
@RequiredArgsConstructor
public class AgentDeviceController {

    private final AgentDeviceService devices;
    private final AgentProfileRepository agentRepo;
    private final SystemUserRepository userRepo;
    private final AuditService auditService;

    private AgentProfile me() {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        return userRepo.findByEmailIgnoreCase(email)
                .flatMap(u -> agentRepo.findByEmailIgnoreCase(u.getEmail()))
                .orElse(null);
    }

    private static Map<String, Object> view(AgentDevice d) {
        return Map.of(
                "id", d.getId(),
                "label", d.getLabel() == null ? "" : d.getLabel(),
                "revoked", d.isRevoked(),
                "lastSeenAt", d.getLastSeenAt() == null ? "" : d.getLastSeenAt().toString(),
                "createdAt", d.getCreatedAt() == null ? "" : d.getCreatedAt().toString());
    }

    @GetMapping
    public ResponseEntity<?> list() {
        AgentProfile agent = me();
        if (agent == null) return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        List<Map<String, Object>> out = devices.list(agent.getId()).stream().map(AgentDeviceController::view).toList();
        return ResponseEntity.ok(out);
    }

    @PostMapping
    public ResponseEntity<?> create(@RequestBody(required = false) Map<String, String> body) {
        AgentProfile agent = me();
        if (agent == null) return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        String label = body != null ? body.get("label") : null;
        var issued = devices.issue(agent.getId(), label);
        auditService.log("CREATE_AGENT_DEVICE", "AGENT_DEVICE", issued.device().getId().toString(),
                "agent=" + agent.getFullName() + " label=" + issued.device().getLabel());
        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of(
                "id", issued.device().getId(),
                "label", issued.device().getLabel(),
                "token", issued.token(),                 // shown once
                "createdAt", issued.device().getCreatedAt().toString()));
    }

    @PostMapping("/{id}/revoke")
    public ResponseEntity<?> revoke(@PathVariable UUID id) {
        AgentProfile agent = me();
        if (agent == null) return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        devices.revoke(id, agent.getId());
        auditService.log("REVOKE_AGENT_DEVICE", "AGENT_DEVICE", id.toString(), "by agent " + agent.getFullName());
        return ResponseEntity.ok(Map.of("revoked", true));
    }
}
