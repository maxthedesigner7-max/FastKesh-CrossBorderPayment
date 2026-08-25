package com.fastkesh.controller.admin;

import com.fastkesh.repository.AuditLogRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/admin/notifications")
public class AdminNotificationController {

    private final AuditLogRepository auditLogRepo;

    public AdminNotificationController(AuditLogRepository auditLogRepo) {
        this.auditLogRepo = auditLogRepo;
    }

    @GetMapping
    public ResponseEntity<?> getNotifications() {
        // findTop100 uses DB-level ORDER BY + LIMIT — no full table scan
        return ResponseEntity.ok(auditLogRepo.findTop100ByOrderByTimestampDesc().stream()
                .limit(10)
                .map(log -> {
                    Map<String, Object> n = new HashMap<>();
                    n.put("id", log.getId());
                    n.put("title", formatTitle(log.getAction().name()));
                    n.put("description", log.getDetails());
                    n.put("time", log.getTimestamp());
                    n.put("type", determineType(log.getAction().name()));
                    n.put("read", false);
                    return n;
                })
                .collect(Collectors.toList()));
    }

    private String formatTitle(String action) {
        if (action.contains("LOGIN")) return "System Access";
        if (action.contains("MERCHANT")) return "Merchant Update";
        if (action.contains("TRANSACTION")) return "New Activity";
        if (action.contains("API")) return "Security Alert";
        return "System Event";
    }

    private String determineType(String action) {
        if (action.contains("LOGIN")) return "info";
        if (action.contains("SECURITY") || action.contains("API")) return "warning";
        if (action.contains("CREATE")) return "success";
        return "info";
    }
}
