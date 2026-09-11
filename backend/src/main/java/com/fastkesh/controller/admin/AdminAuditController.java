package com.fastkesh.controller.admin;

import com.fastkesh.dto.response.PageResponse;
import com.fastkesh.entity.AuditLog;
import com.fastkesh.repository.AuditLogRepository;
import com.fastkesh.util.Paging;
import com.fastkesh.util.Specs;
import org.springframework.data.domain.Sort;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/audit")
public class AdminAuditController {

    private final AuditLogRepository auditRepo;

    public AdminAuditController(AuditLogRepository auditRepo) {
        this.auditRepo = auditRepo;
    }

    /**
     * The whole audit trail, newest first (it used to stop at the latest 100 entries).
     * {@code q}: who, what, target or IP.
     */
    @GetMapping
    public PageResponse<AuditLog> getLogs(@RequestParam(required = false) Integer page,
                                          @RequestParam(required = false) Integer size,
                                          @RequestParam(required = false) String q) {
        var spec = Specs.<AuditLog>search(q, "performerEmail", "performerName", "action", "details", "ipAddress",
                "targetType", "targetId");
        Map<String, Object> summary = new LinkedHashMap<>();
        summary.put("total", auditRepo.count());
        summary.put("today", auditRepo.countByTimestampAfter(LocalDate.now().atStartOfDay()));
        summary.put("performers", auditRepo.countDistinctPerformers());
        return PageResponse.of(auditRepo.findAll(spec,
                Paging.of(page, size, Sort.by(Sort.Direction.DESC, "timestamp"))), summary);
    }
}
