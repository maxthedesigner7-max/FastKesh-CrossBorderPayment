package com.fastkesh.controller.admin;

import com.fastkesh.dto.response.PageResponse;
import com.fastkesh.entity.KycApplication;
import com.fastkesh.entity.KycDocument;
import com.fastkesh.entity.KycStatus;
import com.fastkesh.service.KycService;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.*;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * AdminKycController — one review queue for every agent / merchant KYC
 * application. Approve routes into the existing merchant / agent activation.
 */
@RestController
@RequestMapping("/api/admin/kyc")
@RequiredArgsConstructor
public class AdminKycController {

    private final KycService kyc;

    /** ?status=SUBMITTED to filter; omit for everything, newest first. */
    @GetMapping
    public PageResponse<KycApplication> list(@RequestParam(required = false) String status,
                                             @RequestParam(required = false) Integer page,
                                             @RequestParam(required = false) Integer size) {
        KycStatus s = null;
        if (status != null && !status.isBlank()) {
            try { s = KycStatus.valueOf(status.trim().toUpperCase()); }
            catch (IllegalArgumentException e) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unknown status: " + status);
            }
        }
        return PageResponse.of(kyc.list(s, page, size));
    }

    @GetMapping("/stats")
    public Map<String, Long> stats() {
        return kyc.counts();
    }

    @GetMapping("/{id}")
    public Map<String, Object> detail(@PathVariable UUID id) {
        KycApplication a = kyc.get(id);
        return Map.of("application", a, "documents", kyc.documents(id));
    }

    @GetMapping("/{id}/documents/{docId}")
    public ResponseEntity<ByteArrayResource> document(@PathVariable UUID id, @PathVariable UUID docId) {
        kyc.get(id); // 404 if the application is unknown
        KycDocument d = kyc.document(docId);
        if (!d.getApplicationId().equals(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Document not found");
        }
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(d.getContentType()))
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + d.getFileName() + "\"")
                .body(new ByteArrayResource(d.getBytes()));
    }

    /** body: { decision: APPROVED|REJECTED|MORE_INFO|IN_REVIEW, reviewNotes?, rejectionReason? } */
    @PostMapping("/{id}/decision")
    public KycApplication decide(@PathVariable UUID id, @RequestBody Map<String, String> body) {
        String decision = body.get("decision");
        if (decision == null || decision.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "decision is required");
        }
        KycStatus d;
        try { d = KycStatus.valueOf(decision.trim().toUpperCase()); }
        catch (IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unknown decision: " + decision);
        }
        String admin = SecurityContextHolder.getContext().getAuthentication().getName();
        return kyc.decide(id, d, body.get("reviewNotes"), body.get("rejectionReason"), admin);
    }
}
