package com.fastkesh.config;

import com.fastkesh.entity.SystemUser;
import com.fastkesh.entity.Merchant;
import com.fastkesh.entity.AgentProfile;
import com.fastkesh.entity.AgentStatus;
import com.fastkesh.repository.SystemUserRepository;
import com.fastkesh.repository.MerchantRepository;
import com.fastkesh.repository.AgentProfileRepository;
import com.fastkesh.service.ApiKeyService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.context.annotation.Profile;

import java.math.BigDecimal;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.Optional;
import java.util.UUID;

@Component
@Profile("seed")
@RequiredArgsConstructor
@Slf4j
public class DataInitializer implements CommandLineRunner {

    private final SystemUserRepository userRepo;
    private final MerchantRepository merchantRepo;
    private final AgentProfileRepository agentRepo;
    private final PasswordEncoder passwordEncoder;
    private final com.fastkesh.service.MerchantService merchantService;
    private final ApiKeyService apiKeyService;

    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    private static String generateSecurePassword() {
        byte[] bytes = new byte[24];
        SECURE_RANDOM.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    @Override
    public void run(String... args) {
        log.info("[Security] Initializing default system accounts...");

        ensureSystemUser("admin@fastkesh.com", "Super Admin", "SUPER_ADMIN");
        ensureSystemUser("merchant@fastkesh.com", "Standard Merchant", "MERCHANT");
        ensureSystemUser("agent@fastkesh.com", "Active Agent", "AGENT");

        log.info("[Security] Synchronizing API key metadata...");
        merchantService.migrateExistingKeys();

        log.info("[Security] System accounts synchronized.");
    }

    private void ensureSystemUser(String email, String name, String role) {
        log.info("[Security] Synchronizing account: {}", email);
        Optional<SystemUser> existing = userRepo.findByEmail(email);

        SystemUser user;
        if (existing.isEmpty()) {
            String tempPassword = generateSecurePassword();
            log.info("[Security] Creating new {} account: {} — temporary password issued (change immediately)", role, email);
            user = new SystemUser();
            user.setEmail(email);
            user.setFullName(name);
            user.setPasswordHash(passwordEncoder.encode(tempPassword));
            user.setRole(role);
            user.setMustChangePassword(true);
            userRepo.save(user);
            log.warn("[SEED] Account created: {}  — temporary password issued (store securely and change immediately via the portal)", email);
        } else {
            log.info("[Security] Account already exists: {} — skipping password reset.", email);
            user = existing.get();
            // Only update role, never reset an existing password
            user.setRole(role);
            userRepo.save(user);
        }

        // Ensure associated profiles exist
        if ("MERCHANT".equals(role)) {
            ensureMerchantProfile(email, name);
        } else if ("AGENT".equals(role)) {
            ensureAgentProfile(email, name);
        }
    }

    private void ensureMerchantProfile(String email, String name) {
        Optional<Merchant> existing = merchantRepo.findAll().stream()
                .filter(m -> m.getContactEmail().equalsIgnoreCase(email))
                .findFirst();
        
        if (existing.isEmpty()) {
            log.info("🏢 [Security] Creating Merchant Profile for: {}", email);
            Merchant m = new Merchant();
            m.setBusinessName(name + " Business");
            m.setContactEmail(email);
            // Generate a properly hashed API key immediately — never store raw key without hash
            String plainKey = apiKeyService.generatePlainKey(false);
            m.setApiKey(plainKey);                               // shown once in portal
            m.setApiKeyHash(apiKeyService.hashKey(plainKey));    // used for auth
            m.setApiKeyPrefix(apiKeyService.getPrefix(plainKey)); // displayed in key list
            m.setWebhookSecret("wh_sec_" + UUID.randomUUID().toString().replace("-", ""));
            m.setKycVerified(true);
            m.setSandboxMode(false);
            merchantRepo.save(m);
            log.info("[Security] Merchant API key created for {} (prefix: {})", email, apiKeyService.getPrefix(plainKey));
        }
    }

    private void ensureAgentProfile(String email, String name) {
        Optional<AgentProfile> existing = agentRepo.findByEmail(email);
        
        if (existing.isEmpty()) {
            log.info("🏦 [Security] Creating Agent Profile for: {}", email);
            AgentProfile a = new AgentProfile();
            a.setFullName(name);
            a.setEmail(email);
            a.setCountryCode("US");
            a.setSupportedCurrency("USD");
            a.setUniqueReference("ASE-INIT-" + UUID.randomUUID().toString().substring(0, 4).toUpperCase());
            a.setStatus(AgentStatus.ACTIVE);
            a.setFloatLimitUsd(new BigDecimal("100000.00"));
            agentRepo.save(a);
        }
    }
}
