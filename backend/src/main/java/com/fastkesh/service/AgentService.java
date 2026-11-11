package com.fastkesh.service;

import com.fastkesh.entity.AgentProfile;
import com.fastkesh.entity.AgentStatus;
import com.fastkesh.repository.AgentProfileRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

import com.fastkesh.entity.SystemUser;
import com.fastkesh.repository.SystemUserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;

/**
 * AgentService — Manages agent profiles and float accounts.
 *
 * Balance reads always go through LedgerService (cache ledger 0).
 * This service never directly stores a "balance" number on the entity.
 */
@Service
public class AgentService {

    private static final Logger log = LoggerFactory.getLogger(AgentService.class);

    private final AgentProfileRepository agentRepo;
    private final LedgerService ledgerService;
    private final SystemUserRepository adminRepo;
    private final PasswordEncoder passwordEncoder;
    private final com.fastkesh.repository.UserSessionRepository sessionRepo;

    public AgentService(AgentProfileRepository agentRepo, LedgerService ledgerService,
                        SystemUserRepository adminRepo, PasswordEncoder passwordEncoder,
                        com.fastkesh.repository.UserSessionRepository sessionRepo) {
        this.agentRepo = agentRepo;
        this.ledgerService = ledgerService;
        this.adminRepo = adminRepo;
        this.passwordEncoder = passwordEncoder;
        this.sessionRepo = sessionRepo;
    }

    /**
     * Create a new agent and generate their unique bank reference code.
     */
    @Transactional
    public AgentProfile createAgent(AgentProfile agent) {
        if (agentRepo.existsByEmail(agent.getEmail())) {
            throw new IllegalStateException("Agent already exists with email: " + agent.getEmail());
        }

        // Generate unique reference for bank reconciliation
        String ref = generateUniqueReference(agent.getCountryCode());
        agent.setUniqueReference(ref);
        agent.setStatus(AgentStatus.PENDING);

        AgentProfile saved = agentRepo.save(agent);

        // Auto-provision the portal login with a secure random temporary password.
        String tempPassword = generateTempPassword();
        SystemUser loginUser = new SystemUser();
        loginUser.setEmail(agent.getEmail());
        loginUser.setFullName(agent.getFullName());
        loginUser.setPhone(agent.getPhone());
        loginUser.setRole("AGENT");
        loginUser.setPasswordHash(passwordEncoder.encode(tempPassword));
        loginUser.setMustChangePassword(true);
        adminRepo.save(loginUser);

        // Surfaced once in the create response for the admin to relay out-of-band.
        saved.setTempPassword(tempPassword);

        log.info("[Agent] Created: {} (ref={}) with login provisioned.", saved.getFullName(), ref);
        return saved;
    }

    private static String generateTempPassword() {
        byte[] bytes = new byte[24];
        new java.security.SecureRandom().nextBytes(bytes);
        return java.util.Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    public AgentProfile findById(UUID id) {
        return agentRepo.findById(id)
                .orElseThrow(() -> new java.util.NoSuchElementException("Agent not found: " + id));
    }

    public List<AgentProfile> findAll() {
        return agentRepo.findAll();
    }

    public List<AgentProfile> findActiveAgentsByCurrency(String currency) {
        return agentRepo.findByStatusAndSupportedCurrency(AgentStatus.ACTIVE, currency);
    }

    /**
     * Get current USD float balance for an agent (ledger-backed).
     */
    public BigDecimal getFloatBalance(UUID agentId) {
        return ledgerService.getCurrentBalance(agentId.toString(), "USD");
    }

    @Transactional
    public AgentProfile activateAgent(UUID agentId) {
        AgentProfile agent = findById(agentId);
        agent.setStatus(AgentStatus.ACTIVE);
        return agentRepo.save(agent);
    }

    @Transactional
    public AgentProfile suspendAgent(UUID agentId) {
        AgentProfile agent = findById(agentId);
        agent.setStatus(AgentStatus.SUSPENDED);
        // Kick any live portal session so suspension takes effect immediately.
        sessionRepo.findByUserEmailAndRevokedFalseOrderByLastActiveAtDesc(agent.getEmail())
                .forEach(s -> { s.setRevoked(true); sessionRepo.save(s); });
        return agentRepo.save(agent);
    }

    @Transactional
    public AgentProfile updateAgent(UUID agentId, AgentProfile updates) {
        AgentProfile agent = findById(agentId);
        String oldEmail = agent.getEmail();

        if (updates.getFullName() != null) agent.setFullName(updates.getFullName());
        if (updates.getEmail() != null) {
            String newEmail = updates.getEmail().trim().toLowerCase();
            // The email names the agent's portal login (reset-password and suspend find
            // it by this email). Pointing it at another login's email would hand that
            // login — a staff account, say — to whoever can reset this agent's password.
            if (!newEmail.equalsIgnoreCase(oldEmail)) {
                if (adminRepo.findByEmailIgnoreCase(newEmail).isPresent()) {
                    throw new IllegalStateException("That email already belongs to another FastKesh login.");
                }
                if (agentRepo.findByEmailIgnoreCase(newEmail).isPresent()) {
                    throw new IllegalStateException("Another agent already uses that email.");
                }
            }
            agent.setEmail(newEmail);
        }
        if (updates.getPhone() != null) agent.setPhone(updates.getPhone());
        if (updates.getCountryCode() != null) agent.setCountryCode(updates.getCountryCode());
        if (updates.getSupportedCurrency() != null) agent.setSupportedCurrency(updates.getSupportedCurrency());
        if (updates.getUpiId() != null) agent.setUpiId(updates.getUpiId());
        if (updates.getBkashNumber() != null) agent.setBkashNumber(updates.getBkashNumber());
        if (updates.getEsewaId() != null) agent.setEsewaId(updates.getEsewaId());
        if (updates.getFloatLimitUsd() != null) agent.setFloatLimitUsd(updates.getFloatLimitUsd());
        if (updates.getCommissionRate() != null) agent.setCommissionRate(updates.getCommissionRate());
        if (updates.getStatus() != null) agent.setStatus(updates.getStatus());

        AgentProfile saved = agentRepo.save(agent);

        // Keep the agent's portal login in sync.
        adminRepo.findByEmail(oldEmail).ifPresent(login -> {
            login.setEmail(saved.getEmail());
            login.setFullName(saved.getFullName());
            login.setPhone(saved.getPhone());
            adminRepo.save(login);
        });
        return saved;
    }

    /**
     * Issue a fresh temporary portal password for the agent's login and force a
     * change on next sign-in. Returns the plaintext once for the admin to relay.
     */
    @Transactional
    public String resetPortalPassword(UUID agentId) {
        AgentProfile agent = findById(agentId);
        SystemUser login = adminRepo.findByEmail(agent.getEmail())
                .orElseThrow(() -> new IllegalStateException("No portal login exists for " + agent.getEmail()));
        // Only ever an agent login: never let an agent's email reach a staff (or
        // merchant) account through this endpoint.
        if (!"AGENT".equals(login.getRole())) {
            throw new org.springframework.security.access.AccessDeniedException(
                    "The login for " + agent.getEmail() + " is not an agent login; it can't be reset from here.");
        }
        String tempPassword = generateTempPassword();
        login.setPasswordHash(passwordEncoder.encode(tempPassword));
        login.setMustChangePassword(true);
        adminRepo.save(login);
        // A reset is how a compromised login is recovered — end its live sessions too.
        sessionRepo.revokeAllForUser(login.getEmail());
        return tempPassword;
    }

    /**
     * Generate a unique reconciliation reference e.g. "ASE-BD-0042"
     */
    private String generateUniqueReference(String countryCode) {
        String prefix = "ASE-" + countryCode.toUpperCase() + "-";
        long count = agentRepo.count() + 1;
        return prefix + String.format("%04d", count);
    }
}
