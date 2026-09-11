package com.fastkesh.controller;

import com.fastkesh.entity.AgentProfile;
import com.fastkesh.entity.Merchant;
import com.fastkesh.repository.AgentProfileRepository;
import com.fastkesh.repository.MerchantRepository;
import com.fastkesh.service.AuditService;
import com.fastkesh.service.StatementService;
import com.fastkesh.service.StatementService.Range;
import com.fastkesh.service.StatementService.Statement;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.NoSuchElementException;

/**
 * CSV statements for the Reports page of each portal. Each portal only ever gets
 * its own records: the merchant / agent is resolved from the signed-in user, never
 * from a parameter. {@code from} / {@code to} are inclusive ISO dates (default:
 * the last 30 days, at most a year).
 */
@RestController
@RequiredArgsConstructor
public class StatementController {

    private final StatementService statements;
    private final MerchantRepository merchantRepo;
    private final AgentProfileRepository agentRepo;
    private final AuditService auditService;

    @GetMapping("/api/merchant/reports/{type}")
    public ResponseEntity<byte[]> merchant(@PathVariable String type, Authentication auth,
                                           @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
                                           @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        Merchant m = merchantRepo.findByContactEmailIgnoreCase(auth.getName())
                .orElseThrow(() -> new NoSuchElementException("No merchant profile for this login"));
        return csv(statements.merchant(m.getId(), type, Range.of(from, to)));
    }

    @GetMapping("/api/agent/reports/{type}")
    public ResponseEntity<byte[]> agent(@PathVariable String type, Authentication auth,
                                        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
                                        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        AgentProfile a = agentRepo.findByEmailIgnoreCase(auth.getName())
                .orElseThrow(() -> new NoSuchElementException("No agent profile for this login"));
        return csv(statements.agent(a.getId(), type, Range.of(from, to)));
    }

    @GetMapping("/api/admin/reports/{type}")
    public ResponseEntity<byte[]> admin(@PathVariable String type, Authentication auth,
                                        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
                                        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        Range range = Range.of(from, to);
        Statement s = statements.admin(type, range);
        // Platform-wide exports carry every merchant's data — keep a trail.
        auditService.log("EXPORT_REPORT", "REPORT", type,
                auth.getName() + " exported " + type + " " + range.fromDate() + ".." + range.toDate() + " (" + s.rows() + " rows)");
        return csv(s);
    }

    private static ResponseEntity<byte[]> csv(Statement s) {
        return ResponseEntity.ok()
                .contentType(new MediaType("text", "csv", StandardCharsets.UTF_8))
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.attachment().filename(s.filename()).build().toString())
                .header("X-Row-Count", String.valueOf(s.rows()))
                .body(s.csv());
    }
}
