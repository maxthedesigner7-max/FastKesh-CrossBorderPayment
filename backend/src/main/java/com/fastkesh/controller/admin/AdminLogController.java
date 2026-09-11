package com.fastkesh.controller.admin;

import com.fastkesh.dto.response.PageResponse;
import com.fastkesh.entity.AuditLog;
import com.fastkesh.repository.AuditLogRepository;
import com.fastkesh.util.Paging;
import com.fastkesh.util.Specs;
import org.springframework.data.domain.Sort;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** The signed-in admin's own recent activity (Profile page). It used to return the whole audit table. */
@RestController
@RequestMapping("/api/admin/logs")
public class AdminLogController {

    private final AuditLogRepository auditRepo;

    public AdminLogController(AuditLogRepository auditRepo) {
        this.auditRepo = auditRepo;
    }

    @GetMapping
    public PageResponse<AuditLog> getLogs(Authentication auth,
                                          @RequestParam(required = false) Integer page,
                                          @RequestParam(required = false) Integer size) {
        return PageResponse.of(auditRepo.findAll(Specs.<AuditLog>eq("performerEmail", auth.getName()),
                Paging.of(page, size, Sort.by(Sort.Direction.DESC, "timestamp"))));
    }
}
