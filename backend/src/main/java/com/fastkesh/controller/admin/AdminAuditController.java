package com.fastkesh.controller.admin;

import com.fastkesh.entity.AuditLog;
import com.fastkesh.repository.AuditLogRepository;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin/audit")
public class AdminAuditController {

    private final AuditLogRepository auditRepo;

    public AdminAuditController(AuditLogRepository auditRepo) {
        this.auditRepo = auditRepo;
    }

    @GetMapping
    public List<AuditLog> getLogs() {
        return auditRepo.findTop100ByOrderByTimestampDesc();
    }
}
