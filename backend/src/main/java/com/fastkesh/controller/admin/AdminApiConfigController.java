package com.fastkesh.controller.admin;

import com.fastkesh.entity.AdminApiKey;
import com.fastkesh.repository.AdminApiKeyRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@SuppressWarnings("all")
@RestController
@RequestMapping("/api/admin/api-keys")
public class AdminApiConfigController {

    private static final Logger log = LoggerFactory.getLogger(AdminApiConfigController.class);
    private final AdminApiKeyRepository apiKeyRepo;
    private final com.fastkesh.service.AuditService auditService;

    public AdminApiConfigController(AdminApiKeyRepository apiKeyRepo, com.fastkesh.service.AuditService auditService) {
        this.apiKeyRepo = apiKeyRepo;
        this.auditService = auditService;
    }

    @GetMapping
    public ResponseEntity<List<AdminApiKey>> listKeys() {
        return ResponseEntity.ok(apiKeyRepo.findByStatus("ACTIVE"));
    }

    @PostMapping
    public ResponseEntity<?> createKey(@RequestBody Map<String, String> body) {
        String label = body.getOrDefault("label", "Default Key");
        
        // Generate raw key
        byte[] bytes = new byte[32];
        new SecureRandom().nextBytes(bytes);
        String rawKey = "fk_live_" + Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        
        // Secure SHA-256 hashing
        String keyHash = hashKey(rawKey);
        
        AdminApiKey apiKey = new AdminApiKey();
        apiKey.setLabel(label);
        apiKey.setKeyHash(keyHash);
        apiKey.setApiKey(rawKey);
        apiKey.setApiKeyPrefix(rawKey.substring(0, 12) + "...");
        apiKey.setStatus("ACTIVE");
        apiKeyRepo.save(apiKey);
        
        auditService.log("CREATE_API_KEY", "PLATFORM_KEY", apiKey.getId().toString(), "Label: " + label);
        
        return ResponseEntity.ok(Map.of("rawKey", rawKey, "apiKey", apiKey));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> revokeKey(@PathVariable UUID id) {
        log.info("Revoking API key: {}", id);
        AdminApiKey key = apiKeyRepo.findById(id).orElseThrow();
        key.setStatus("REVOKED");
        apiKeyRepo.save(key);
        
        log.info("Key status updated, calling audit...");
        auditService.log("REVOKE_API_KEY", "PLATFORM_KEY", id.toString(), "Label: " + key.getLabel());
        
        return ResponseEntity.ok(Map.of("message", "Key revoked"));
    }

    private String hashKey(String rawKey) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(rawKey.getBytes(StandardCharsets.UTF_8));
            return Base64.getEncoder().encodeToString(hash);
        } catch (NoSuchAlgorithmException e) {
            throw new RuntimeException("SHA-256 not available", e);
        }
    }
}
