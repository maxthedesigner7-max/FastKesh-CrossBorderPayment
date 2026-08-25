package com.fastkesh.controller.admin;

import com.fastkesh.entity.PlatformWebhook;
import com.fastkesh.repository.PlatformWebhookRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.security.SecureRandom;
import java.util.Base64;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/admin/platform-webhooks")
@RequiredArgsConstructor
public class PlatformWebhookController {

    private final PlatformWebhookRepository repository;
    private final com.fastkesh.service.AuditService auditService;

    @GetMapping
    public List<PlatformWebhook> getAll() {
        return repository.findAll();
    }

    @PostMapping
    public PlatformWebhook create(@RequestBody PlatformWebhook webhook) {
        if (webhook.getSecret() == null) {
            webhook.setSecret(generateSecret());
        }
        PlatformWebhook saved = repository.save(webhook);
        auditService.log("CREATE_PLATFORM_WEBHOOK", "PLATFORM_WEBHOOK", ((Object) saved.getId()).toString(), "URL: " + saved.getUrl());
        return saved;
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> delete(@PathVariable UUID id) {
        repository.deleteById(id);
        auditService.log("DELETE_PLATFORM_WEBHOOK", "PLATFORM_WEBHOOK", ((Object) id).toString(), "Global webhook removed");
        return ResponseEntity.ok().build();
    }

    private String generateSecret() {
        byte[] bytes = new byte[32];
        new SecureRandom().nextBytes(bytes);
        return "whsec_global_" + Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }
}
