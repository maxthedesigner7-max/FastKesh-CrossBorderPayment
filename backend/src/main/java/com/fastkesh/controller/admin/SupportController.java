package com.fastkesh.controller.admin;

import com.fastkesh.dto.response.PageResponse;
import com.fastkesh.entity.SupportTicket;
import com.fastkesh.entity.TicketStatus;
import com.fastkesh.service.SupportService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/admin/support")
@RequiredArgsConstructor
@PreAuthorize("hasRole('SUPER_ADMIN')")
public class SupportController {

    private final SupportService supportService;

    @GetMapping("/tickets")
    public ResponseEntity<?> getAllTickets(@RequestParam(required = false) String status,
                                           @RequestParam(required = false) String q,
                                           @RequestParam(required = false) Integer page,
                                           @RequestParam(required = false) Integer size) {
        TicketStatus st = com.fastkesh.util.Paging.parseEnum(TicketStatus.class, status, "status");
        return ResponseEntity.ok(PageResponse.of(supportService.getTickets(st, q, page, size),
                com.fastkesh.util.Summaries.counts(supportService.countByStatus())));
    }

    @GetMapping("/tickets/{id}")
    public ResponseEntity<?> getTicket(@PathVariable UUID id) {
        return ResponseEntity.ok(supportService.getTicket(id));
    }

    @PostMapping("/tickets/{id}/responses")
    public ResponseEntity<?> addResponse(@PathVariable UUID id, @RequestBody AdminResponseRequest req) {
        String adminEmail = org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication().getName();
        return ResponseEntity.ok(supportService.addResponse(
            id,
            req.message(),
            "FastKesh Support",
            adminEmail,
            true
        ));
    }

    @PutMapping("/tickets/{id}/status")
    public ResponseEntity<?> updateStatus(@PathVariable UUID id, @RequestBody StatusUpdateRequest req) {
        supportService.updateStatus(id, req.status());
        return ResponseEntity.ok().build();
    }

    public record AdminResponseRequest(String message) {}
    public record StatusUpdateRequest(TicketStatus status) {}
}
