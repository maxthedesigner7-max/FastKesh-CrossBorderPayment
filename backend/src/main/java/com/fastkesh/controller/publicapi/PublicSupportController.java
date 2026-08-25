package com.fastkesh.controller.publicapi;

import com.fastkesh.service.SupportService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/public/support")
@RequiredArgsConstructor
public class PublicSupportController {

    private final SupportService supportService;

    @PostMapping("/tickets")
    public ResponseEntity<?> createTicket(@RequestBody CreateTicketRequest req) {
        return ResponseEntity.ok(supportService.createTicket(
            req.email(),
            req.name(),
            req.subject(),
            req.message(),
            req.transactionId()
        ));
    }

    @GetMapping("/tickets/{id}")
    public ResponseEntity<?> getTicket(@PathVariable UUID id) {
        return ResponseEntity.ok(supportService.getTicket(id));
    }

    @PostMapping("/tickets/{id}/responses")
    public ResponseEntity<?> addResponse(@PathVariable UUID id, @RequestBody ResponseRequest req) {
        return ResponseEntity.ok(supportService.addResponse(
            id,
            req.message(),
            req.name(),
            req.email(),
            false
        ));
    }

    public record CreateTicketRequest(String email, String name, String subject, String message, UUID transactionId) {}
    public record ResponseRequest(String message, String name, String email) {}
}
