package com.fastkesh.config;

import com.fastkesh.entity.SystemUser;
import com.fastkesh.entity.Merchant;
import com.fastkesh.entity.AgentProfile;
import com.fastkesh.entity.AgentStatus;
import com.fastkesh.repository.SystemUserRepository;
import com.fastkesh.repository.MerchantRepository;
import com.fastkesh.repository.AgentProfileRepository;
import com.fastkesh.repository.UserSessionRepository;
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
import java.util.Set;
import java.util.UUID;

/**
 * Seeds the three portal accounts ({@code admin@}, {@code merchant@},
 * {@code agent@fastkesh.com}) on boot with the {@code seed} profile.
 *
 * <p>An account that is new — or still holds a password published in the source
 * tree (see {@code V38__revoke_published_credentials.sql}) — gets a random
 * temporary password, printed once to the log. That log line is how a fresh
 * install signs in for the first time; the portals refuse everything but
 * "set a new password" until it is changed.
 */
@Component
@Profile("seed")
@RequiredArgsConstructor
@Slf4j
public class DataInitializer implements CommandLineRunner {

    /**
     * Bcrypt hashes earlier migrations committed to the repository (all
     * "admin123"), and the marker V38 writes over them. An account holding one of
     * these has no secret password at all.
     */
    static final Set<String> PUBLISHED_PASSWORD_HASHES = Set.of(
            "$2a$10$8.UnVuG9HHgffUDAlk8qfOuVGkqRzgVymGe07xd00DMxs.7uKCQqO",
            "$2a$10$wI5f6Q8i3G0Zz.Tj/q9Vme0Tf1vW1nE6j6Z2Y1h/t6y1l1j1u1j1u",
            "$2a$10$Y50UaEVPxy9uK8/b.H.2/e3fHlA.eNqZ.pYV8X6j1u6L3M7N6q3C.",
            "$2a$10$bS/QNmKzAveMoAxWmr5BkOtRecNVfxvPidTCOmZ06456e9g4DheYW",
            "{revoked}published-default-credential");

    private final SystemUserRepository userRepo;
    private final MerchantRepository merchantRepo;
    private final AgentProfileRepository agentRepo;
    private final PasswordEncoder passwordEncoder;
    private final ApiKeyService apiKeyService;
    private final UserSessionRepository sessionRepo;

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

        log.info("[Security] System accounts synchronized.");
    }

    private void ensureSystemUser(String email, String name, String role) {
        log.info("[Security] Synchronizing account: {}", email);
        Optional<SystemUser> existing = userRepo.findByEmail(email);

        SystemUser user;
        if (existing.isEmpty()) {
            user = new SystemUser();
            user.setEmail(email);
            user.setFullName(name);
            user.setRole(role);
            String tempPassword = issueTemporaryPassword(user);
            userRepo.save(user);
            announce(email, tempPassword, "account created");
        } else {
            user = existing.get();
            user.setRole(role);
            if (PUBLISHED_PASSWORD_HASHES.contains(user.getPasswordHash())) {
                // Still on a password anyone can read in the repository: replace it.
                String tempPassword = issueTemporaryPassword(user);
                sessionRepo.revokeAllForUser(email);
                announce(email, tempPassword, "its published default password was replaced");
            } else {
                log.info("[Security] Account already exists: {} — password left as is.", email);
            }
            userRepo.save(user);
        }

        // Ensure associated profiles exist
        if ("MERCHANT".equals(role)) {
            ensureMerchantProfile(email, name);
        } else if ("AGENT".equals(role)) {
            ensureAgentProfile(email, name);
        }
    }

    private String issueTemporaryPassword(SystemUser user) {
        String tempPassword = generateSecurePassword();
        user.setPasswordHash(passwordEncoder.encode(tempPassword));
        user.setMustChangePassword(true);
        return tempPassword;
    }

    /**
     * The one channel a fresh install has for its first sign-in (SETUP.md). The
     * password is temporary: the API refuses everything but changing it.
     */
    private static void announce(String email, String tempPassword, String why) {
        log.warn("[SEED] {} — {}. Temporary password (shown once, must be changed at first sign-in): {}",
                email, why, tempPassword);
    }

    private void ensureMerchantProfile(String email, String name) {
        Optional<Merchant> existing = merchantRepo.findAll().stream()
                .filter(m -> m.getContactEmail().equalsIgnoreCase(email))
                .findFirst();
        
        if (existing.isEmpty()) {
            log.info("[Security] Creating Merchant Profile for: {}", email);
            Merchant m = new Merchant();
            m.setBusinessName(name + " Business");
            m.setContactEmail(email);
            // Generate a properly hashed API key immediately — never store raw key without hash
            String plainKey = apiKeyService.generatePlainKey(false);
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
            log.info("[Security] Creating Agent Profile for: {}", email);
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
