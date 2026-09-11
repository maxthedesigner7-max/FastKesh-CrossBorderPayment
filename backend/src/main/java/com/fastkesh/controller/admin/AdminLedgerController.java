package com.fastkesh.controller.admin;

import com.fastkesh.service.LedgerIntegrityService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Ledger integrity: the last scheduled check, or run one now. */
@RestController
@RequestMapping("/api/admin/ledger/integrity")
@RequiredArgsConstructor
public class AdminLedgerController {

    private final LedgerIntegrityService integrity;

    @GetMapping
    public LedgerIntegrityService.Report last() {
        LedgerIntegrityService.Report r = integrity.lastReport();
        return r != null ? r : integrity.check();
    }

    @PostMapping("/run")
    public LedgerIntegrityService.Report runNow() {
        return integrity.check();
    }
}
