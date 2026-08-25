package com.fastkesh.controller.admin;

import com.fastkesh.entity.AuditLog;
import com.fastkesh.repository.AuditLogRepository;
import org.springframework.data.domain.Sort;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/admin/logs")
public class AdminLogController {

    private final AuditLogRepository auditRepo;

    public AdminLogController(AuditLogRepository auditRepo) {
        this.auditRepo = auditRepo;
    }

    @GetMapping
    public List<AuditLog> getLogs() {
        return auditRepo.findAll(Sort.by(Sort.Direction.DESC, "timestamp"));
    }
}
