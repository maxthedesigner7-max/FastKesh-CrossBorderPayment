package com.fastkesh.service;

import com.fastkesh.entity.SystemUser;
import com.fastkesh.entity.Merchant;
import com.fastkesh.entity.MerchantStatus;
import com.fastkesh.entity.Transaction;
import com.fastkesh.entity.MerchantWithdrawal;
import com.fastkesh.repository.SystemUserRepository;
import com.fastkesh.repository.MerchantRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Async;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestTemplate;

import java.time.LocalDateTime;
import java.math.BigDecimal;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

/**
 * MerchantService — Manages merchant profiles and outbound webhooks.
 */
@Service
public class MerchantService {

    private static final Logger log = LoggerFactory.getLogger(MerchantService.class);

    private final MerchantRepository merchantRepo;
    private final LedgerService ledgerService;
    private final RestTemplate restTemplate;
    private final SystemUserRepository adminUserRepo;
    private final PasswordEncoder passwordEncoder;
    private final AuditService auditService;
    private final ApiKeyService apiKeyService;
    private final WebhookRetryService webhookRetryService;
    private final com.fastkesh.repository.MerchantWithdrawalRepository withdrawalRepo;
    private final com.fastkesh.repository.PlatformWebhookRepository platformWebhookRepo;
    private final com.fastkesh.repository.UserSessionRepository sessionRepo;
    private final com.fasterxml.jackson.databind.ObjectMapper objectMapper;
    private final WebhookUrlPolicy webhookUrlPolicy;

    public MerchantService(MerchantRepository merchantRepo,
                           LedgerService ledgerService,
                           RestTemplate restTemplate,
                           SystemUserRepository adminUserRepo,
                           PasswordEncoder passwordEncoder,
                           com.fastkesh.repository.WebhookDeliveryRepository webhookRepo,
                           AuditService auditService,
                           ApiKeyService apiKeyService,
                           WebhookRetryService webhookRetryService,
                           com.fastkesh.repository.MerchantWithdrawalRepository withdrawalRepo,
                           com.fastkesh.repository.PlatformWebhookRepository platformWebhookRepo,
                           com.fastkesh.repository.UserSessionRepository sessionRepo,
                           com.fasterxml.jackson.databind.ObjectMapper objectMapper,
                           WebhookUrlPolicy webhookUrlPolicy) {
        this.merchantRepo = merchantRepo;
        this.ledgerService = ledgerService;
        this.restTemplate = restTemplate;
        this.adminUserRepo = adminUserRepo;
        this.passwordEncoder = passwordEncoder;
        // this.webhookRepo = webhookRepo; // Removed
        this.auditService = auditService;
        this.apiKeyService = apiKeyService;
        this.webhookRetryService = webhookRetryService;
        this.withdrawalRepo = withdrawalRepo;
        this.platformWebhookRepo = platformWebhookRepo;
        this.sessionRepo = sessionRepo;
        this.objectMapper = objectMapper;
        this.webhookUrlPolicy = webhookUrlPolicy;
    }

    @Transactional
    public Merchant createMerchant(Merchant merchant) {
        // Never trust client-supplied identity / credential fields on create — the
        // API key, its hash and prefix are minted below; KYC starts unverified.
        merchant.setId(null);
        merchant.setApiKey(null);
        merchant.setApiKeyHash(null);
        merchant.setApiKeyPrefix(null);
        merchant.setWebhookSecret(null);
        merchant.setKycVerified(false);
        webhookUrlPolicy.validate(merchant.getWebhookUrl());

        if (merchantRepo.existsByContactEmail(merchant.getContactEmail())) {
            throw new IllegalStateException("Merchant already exists: " + merchant.getContactEmail());
        }
        if (adminUserRepo.findByEmail(merchant.getContactEmail()).isPresent()) {
            throw new IllegalStateException("Administrative email already in use by another account");
        }

        String plainKey = apiKeyService.generatePlainKey(merchant.isSandboxMode());
        merchant.setApiKeyHash(apiKeyService.hashKey(plainKey));
        merchant.setApiKeyPrefix(apiKeyService.getPrefix(plainKey));
        merchant.setApiKey(plainKey);

        merchant.setWebhookSecret(generateWebhookSecret());
        merchant.setStatus(MerchantStatus.PENDING);

        Merchant saved = merchantRepo.save(merchant);

        // Auto-provision login credential with a secure random temporary password.
        String tempPassword = generateSecurePassword();
        SystemUser login = new SystemUser();
        login.setEmail(merchant.getContactEmail());
        login.setFullName(merchant.getBusinessName());
        login.setPasswordHash(passwordEncoder.encode(tempPassword));
        login.setMustChangePassword(true);
        login.setRole("MERCHANT");
        adminUserRepo.save(login);

        // The temp password and plain key travel back in this one response only —
        // never logged, never re-readable from the DB.
        saved.setApiKey(plainKey);
        saved.setTempPassword(tempPassword);

        log.info("[Merchant] Created: {} (key prefix: {})", saved.getBusinessName(),
                apiKeyService.getPrefix(plainKey));
        return saved;
    }

    public Merchant findById(UUID id) {
        return merchantRepo.findById(id)
                .orElseThrow(() -> new java.util.NoSuchElementException("Merchant not found: " + id));
    }

    /**
     * Money moves only for an ACTIVE merchant: not before FastKesh has verified and
     * activated it (KYB), and not while it is suspended. Answered as 403.
     */
    public static void requireActive(Merchant m) {
        if (m.getStatus() == MerchantStatus.ACTIVE) return;
        throw new org.springframework.security.access.AccessDeniedException(m.getStatus() == MerchantStatus.SUSPENDED
                ? "This merchant account is suspended. Contact FastKesh support."
                : "This merchant account is not active yet. Payments and settlements open once FastKesh "
                        + "has verified and activated it.");
    }

    public BigDecimal getMerchantBalance(UUID merchantId) {
        return ledgerService.getCurrentBalance(merchantId.toString(), "USD");
    }

    @Transactional
    public Merchant approveKyc(UUID merchantId) {
        Merchant merchant = findById(merchantId);
        merchant.setKycVerified(true);
        merchant.setKybStatus("VERIFIED");
        merchant.setStatus(MerchantStatus.ACTIVE);
        
        // Ensure portal user account exists
        ensureMerchantUserAccount(merchant);
        
        Merchant saved = merchantRepo.save(merchant);

        // Audit log
        auditService.log("APPROVE_KYC", "MERCHANT", merchantId.toString(), 
                "Approved KYC and activated merchant " + merchant.getBusinessName());

        return saved;
    }

    private void ensureMerchantUserAccount(Merchant merchant) {
        if (adminUserRepo.findByEmail(merchant.getContactEmail()).isEmpty()) {
            String tempPassword = generateSecurePassword();
            SystemUser login = new SystemUser();
            login.setEmail(merchant.getContactEmail());
            login.setFullName(merchant.getBusinessName());
            login.setPasswordHash(passwordEncoder.encode(tempPassword));
            login.setMustChangePassword(true);
            login.setRole("MERCHANT");
            adminUserRepo.save(login);
            log.warn("[Merchant] Portal login provisioned for {} — a temporary password was set; " +
                    "reset it from the admin panel and relay it out-of-band.", merchant.getContactEmail());
        }
    }

    /**
     * Patch-update editable merchant fields from the admin panel. Non-null fields
     * on {@code updates} overwrite; identity/secret fields (api key, webhook
     * secret, timestamps) are never touched here. When the contact email changes,
     * the linked portal login row is kept in sync.
     */
    @Transactional
    public Merchant updateMerchant(UUID merchantId, Merchant updates) {
        Merchant m = findById(merchantId);
        String oldEmail = m.getContactEmail();

        if (updates.getContactEmail() != null) {
            String newEmail = updates.getContactEmail().trim().toLowerCase();
            // The contact email names the merchant's portal login (reset-password,
            // suspend and sign-in all find it by this email). Pointing it at an email
            // another login already uses would hand that login — a staff account,
            // say — to whoever can reset this merchant's password.
            if (!newEmail.equalsIgnoreCase(oldEmail)) {
                if (adminUserRepo.findByEmailIgnoreCase(newEmail).isPresent()) {
                    throw new IllegalStateException("That email already belongs to another FastKesh login.");
                }
                if (merchantRepo.findByContactEmailIgnoreCase(newEmail).isPresent()) {
                    throw new IllegalStateException("Another merchant already uses that email.");
                }
            }
            m.setContactEmail(newEmail);
        }
        if (updates.getBusinessName() != null)   m.setBusinessName(updates.getBusinessName());
        if (updates.getContactPhone() != null)   m.setContactPhone(updates.getContactPhone());
        if (updates.getWebsite() != null)        m.setWebsite(updates.getWebsite());
        if (updates.getCountryCode() != null)    m.setCountryCode(updates.getCountryCode());
        if (updates.getCurrency() != null)       m.setCurrency(updates.getCurrency());
        if (updates.getCommissionRate() != null) m.setCommissionRate(updates.getCommissionRate());
        if (updates.getPayoutFeeRate() != null)  m.setPayoutFeeRate(updates.getPayoutFeeRate());
        if (updates.getAllowedIps() != null)     m.setAllowedIps(updates.getAllowedIps());
        if (updates.getStatus() != null)         m.setStatus(updates.getStatus());
        // primitive booleans: always applied
        m.setSandboxMode(updates.isSandboxMode());
        m.setKycVerified(updates.isKycVerified());

        if (!m.getContactEmail().equalsIgnoreCase(oldEmail)) {
            adminUserRepo.findByEmail(oldEmail).ifPresent(login -> {
                login.setEmail(m.getContactEmail());
                login.setFullName(m.getBusinessName());
                adminUserRepo.save(login);
            });
        } else if (updates.getBusinessName() != null) {
            adminUserRepo.findByEmail(oldEmail).ifPresent(login -> {
                login.setFullName(m.getBusinessName());
                adminUserRepo.save(login);
            });
        }

        Merchant saved = merchantRepo.save(m);
        auditService.log("UPDATE_MERCHANT", "MERCHANT", merchantId.toString(),
                "Admin updated merchant profile: " + saved.getBusinessName());
        return saved;
    }

    @Transactional
    public Merchant setStatus(UUID merchantId, MerchantStatus status) {
        Merchant m = findById(merchantId);
        m.setStatus(status);
        if (status == MerchantStatus.ACTIVE) {
            ensureMerchantUserAccount(m);
        } else if (status == MerchantStatus.SUSPENDED) {
            // Kick any live portal session so suspension takes effect immediately.
            sessionRepo.findByUserEmailAndRevokedFalseOrderByLastActiveAtDesc(m.getContactEmail())
                    .forEach(s -> { s.setRevoked(true); sessionRepo.save(s); });
        }
        Merchant saved = merchantRepo.save(m);
        auditService.log("MERCHANT_STATUS_CHANGE", "MERCHANT", merchantId.toString(),
                "Status set to " + status);
        return saved;
    }

    /**
     * Issue a fresh temporary portal password for the merchant's login and force
     * a change on next sign-in. Returns the plaintext once for the admin to relay.
     */
    @Transactional
    public String resetPortalPassword(UUID merchantId) {
        Merchant m = findById(merchantId);
        SystemUser login = adminUserRepo.findByEmail(m.getContactEmail())
                .orElseThrow(() -> new IllegalStateException("No portal login exists for " + m.getContactEmail()));
        // Only ever a merchant login: never let a merchant's contact email reach a
        // staff (or agent) account through this endpoint.
        if (!"MERCHANT".equals(login.getRole())) {
            throw new org.springframework.security.access.AccessDeniedException(
                    "The login for " + m.getContactEmail() + " is not a merchant login; it can't be reset from here.");
        }
        String tempPassword = generateSecurePassword();
        login.setPasswordHash(passwordEncoder.encode(tempPassword));
        login.setMustChangePassword(true);
        adminUserRepo.save(login);
        // A reset is how a compromised login is recovered — end its live sessions too.
        sessionRepo.revokeAllForUser(login.getEmail());
        auditService.log("MERCHANT_PASSWORD_RESET", "MERCHANT", merchantId.toString(),
                "Admin reset portal password for " + m.getContactEmail());
        return tempPassword;
    }

    private static String generateSecurePassword() {
        byte[] bytes = new byte[24];
        new SecureRandom().nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    @Transactional
    public Merchant updateWebhookUrl(UUID merchantId, String url) {
        webhookUrlPolicy.validate(url);
        Merchant m = findById(merchantId);
        m.setWebhookUrl(url);
        Merchant saved = merchantRepo.save(m);
        auditService.log("WEBHOOK_UPDATED", "MERCHANT", merchantId.toString(), "Updated webhook URL to " + url);
        return saved;
    }

    @Transactional
    public String regenerateApiKey(UUID merchantId) {
        Merchant merchant = findById(merchantId);
        String plainKey = apiKeyService.generatePlainKey(merchant.isSandboxMode());
        merchant.setApiKeyHash(apiKeyService.hashKey(plainKey));
        merchant.setApiKeyPrefix(apiKeyService.getPrefix(plainKey));
        merchant.setApiKey(plainKey); // Fix: Ensure the display key is updated too
        merchantRepo.save(merchant);
        return plainKey;
    }

    @Transactional
    public java.util.List<com.fastkesh.entity.MerchantWithdrawal> processBulkWithdrawals(UUID merchantId, com.fastkesh.dto.BulkPayoutRequest req) {
        // Acquire pessimistic DB lock on the merchant row to prevent double-spending.
        // Uses SELECT FOR UPDATE via findAndLockById — no ledger noise entry needed.
        Merchant merchant = merchantRepo.findAndLockById(merchantId)
                .orElseThrow(() -> new java.util.NoSuchElementException("Merchant not found: " + merchantId));
        BigDecimal totalAmount = req.payouts().stream()
                .map(com.fastkesh.dto.BulkPayoutRequest.PayoutItem::amount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        // The ledger, not the cache: this decides whether money may leave.
        BigDecimal currentBalance = ledgerService.getLedgerBalance(merchantId.toString(), "USD");
        if (currentBalance.compareTo(totalAmount) < 0) {
            throw new IllegalStateException("Insufficient balance for bulk payout. Required: " + totalAmount + ", Available: " + currentBalance);
        }

        java.util.List<com.fastkesh.entity.MerchantWithdrawal> results = new java.util.ArrayList<>();

        for (com.fastkesh.dto.BulkPayoutRequest.PayoutItem item : req.payouts()) {
            if (withdrawalRepo.existsByExternalId(item.externalId())) {
                log.warn("[Payout] Skipping duplicate externalId: {}", item.externalId());
                continue;
            }

            BigDecimal amount = item.amount();
            BigDecimal fee = java.math.BigDecimal.ZERO;
            if (merchant.getPayoutFeeRate() != null && merchant.getPayoutFeeRate().compareTo(java.math.BigDecimal.ZERO) > 0) {
                fee = amount.multiply(merchant.getPayoutFeeRate())
                        .divide(new java.math.BigDecimal("100"), 6, java.math.RoundingMode.HALF_UP);
            }

            com.fastkesh.entity.MerchantWithdrawal w = new com.fastkesh.entity.MerchantWithdrawal();
            w.setExternalId(item.externalId());
            w.setMerchantId(merchantId);
            w.setMerchantName(merchant.getBusinessName());
            w.setAmount(amount);
            w.setCurrency(item.currency());
            w.setBankName(item.bankName());
            w.setAccountNumber(item.accountNumber());
            w.setAccountName(item.accountName());
            w.setStatus(com.fastkesh.entity.WithdrawalStatus.PENDING);

            MerchantWithdrawal saved = withdrawalRepo.save(w);
            results.add(saved);

            // Debit the ledger for the principal
            ledgerService.postManualEntry(
                    merchantId.toString(),
                    "USD",
                    amount,
                    com.fastkesh.entity.LedgerEntryType.DEBIT,
                    com.fastkesh.entity.AccountType.MERCHANT,
                    "Bulk Payout Withdrawal: " + item.externalId()
            );

            // Debit the ledger for the fee (if any)
            if (fee.compareTo(java.math.BigDecimal.ZERO) > 0) {
                ledgerService.postManualEntry(
                        merchantId.toString(),
                        "USD",
                        fee,
                        com.fastkesh.entity.LedgerEntryType.DEBIT,
                        com.fastkesh.entity.AccountType.MERCHANT,
                        "Payout Fee (" + merchant.getPayoutFeeRate() + "%): " + item.externalId()
                );
                
                // Credit Platform Revenue
                ledgerService.postManualEntry(
                        "PLATFORM",
                        "USD",
                        fee,
                        com.fastkesh.entity.LedgerEntryType.CREDIT,
                        com.fastkesh.entity.AccountType.PLATFORM,
                        "Payout Fee Revenue from " + merchant.getBusinessName()
                );
            }
        }

        auditService.log("BULK_PAYOUT", "MERCHANT", merchantId.toString(), 
                "Processed bulk payout of " + results.size() + " items, total USD " + totalAmount);

        return results;
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Webhook — fire async, signed with HMAC-SHA256
    // ─────────────────────────────────────────────────────────────────────────

    /** Backwards-compatible entry point: the terminal success event. */
    @Async
    public void notifyMerchant(Transaction txn) {
        notifyMerchant(txn, "payment.succeeded");
    }

    /**
     * Fire a payment webhook for {@code event} — one of {@code payment.succeeded},
     * {@code payment.failed}, {@code payment.pending}. Body is JSON-serialised, so
     * metadata with quotes / newlines is safe. Runs off the request thread.
     */
    @Async
    public void notifyMerchant(Transaction txn, String event) {
        Merchant merchant = merchantRepo.findById(txn.getMerchantId()).orElse(null);
        if (merchant == null) return;

        // A per-payment callbackUrl overrides the merchant's webhook; a blank one doesn't.
        String targetUrl = txn.getCallbackUrl() != null && !txn.getCallbackUrl().isBlank()
                ? txn.getCallbackUrl() : merchant.getWebhookUrl();
        if (targetUrl == null || targetUrl.isBlank()) {
            log.warn("[Merchant] No webhook URL for merchant={}. Skipping {}.", merchant.getBusinessName(), event);
            return;
        }

        long timestamp = System.currentTimeMillis() / 1000;
        String json;
        try {
            json = objectMapper.writeValueAsString(
                    com.fastkesh.dto.webhook.PaymentEventPayload.from(txn, event, timestamp));
        } catch (com.fasterxml.jackson.core.JsonProcessingException e) {
            log.error("[Webhook] Failed to serialise {} payload for txn {}", event, txn.getId(), e);
            return;
        }

        String signature = hmacSha256(timestamp + "." + json, merchant.getWebhookSecret());
        webhookRetryService.queueWebhook(
                merchant.getId().toString(), txn.getId().toString(), event, targetUrl, json, signature, timestamp);

        // Global platform webhooks get the same body.
        platformWebhookRepo.findAll().stream()
                .filter(com.fastkesh.entity.PlatformWebhook::isActive)
                .forEach(pw -> webhookRetryService.queueWebhook(
                        "PLATFORM", txn.getId().toString(), event, pw.getUrl(), json,
                        hmacSha256(timestamp + "." + json, pw.getSecret()), timestamp));
    }

    /**
     * Fire a settlement webhook — {@code payout.completed} or {@code payout.failed}.
     */
    @Async
    public void notifyPayout(com.fastkesh.entity.PayoutRequest pr, String event) {
        Merchant merchant = merchantRepo.findById(pr.getMerchantId()).orElse(null);
        if (merchant == null || merchant.getWebhookUrl() == null) return;

        long timestamp = System.currentTimeMillis() / 1000;
        String json;
        try {
            json = objectMapper.writeValueAsString(
                    com.fastkesh.dto.webhook.PayoutEventPayload.from(pr, event, timestamp));
        } catch (com.fasterxml.jackson.core.JsonProcessingException e) {
            log.error("[Webhook] Failed to serialise {} payload for payout {}", event, pr.getId(), e);
            return;
        }

        String signature = hmacSha256(timestamp + "." + json, merchant.getWebhookSecret());
        webhookRetryService.queueWebhook(
                merchant.getId().toString(), pr.getId().toString(), event, merchant.getWebhookUrl(),
                json, signature, timestamp);

        platformWebhookRepo.findAll().stream()
                .filter(com.fastkesh.entity.PlatformWebhook::isActive)
                .forEach(pw -> webhookRetryService.queueWebhook(
                        "PLATFORM", pr.getId().toString(), event, pw.getUrl(), json,
                        hmacSha256(timestamp + "." + json, pw.getSecret()), timestamp));
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Helpers
    // ─────────────────────────────────────────────────────────────────────────

    private String generateApiKey() {
        return generateApiKeyWithPrefix("sk_live_");
    }

    private String generateApiKeyWithPrefix(String prefix) {
        byte[] bytes = new byte[32];
        new SecureRandom().nextBytes(bytes);
        return prefix + Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    private String generateWebhookSecret() {
        byte[] bytes = new byte[32];
        new SecureRandom().nextBytes(bytes);
        return "whsec_" + Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    private String hmacSha256(String data, String secret) {
        if (secret == null) return "unsigned";
        try {
            javax.crypto.Mac mac = javax.crypto.Mac.getInstance("HmacSHA256");
            mac.init(new javax.crypto.spec.SecretKeySpec(
                    secret.getBytes(java.nio.charset.StandardCharsets.UTF_8), "HmacSHA256"));
            byte[] raw = mac.doFinal(data.getBytes(java.nio.charset.StandardCharsets.UTF_8));
            StringBuilder sb = new StringBuilder();
            for (byte b : raw) sb.append(String.format("%02x", b));
            return sb.toString();
        } catch (Exception e) {
            log.error("[Webhook] HMAC computation failed", e);
            return "error";
        }
    }

    /**
     * Timing-safe HMAC comparison — prevents timing attacks on signature verification.
     * Use this when checking inbound webhook signatures from merchants.
     */
    public boolean verifyHmacSignature(String data, String secret, String incomingSignature) {
        if (secret == null || incomingSignature == null) return false;
        String expected = hmacSha256(data, secret);
        return MessageDigest.isEqual(
                expected.getBytes(java.nio.charset.StandardCharsets.UTF_8),
                incomingSignature.getBytes(java.nio.charset.StandardCharsets.UTF_8));
    }

    private String toJson(Object obj) {
        try {
            com.fasterxml.jackson.databind.ObjectMapper mapper = new com.fasterxml.jackson.databind.ObjectMapper();
            mapper.registerModule(new com.fasterxml.jackson.datatype.jsr310.JavaTimeModule());
            mapper.disable(com.fasterxml.jackson.databind.SerializationFeature.WRITE_DATES_AS_TIMESTAMPS);
            return mapper.writeValueAsString(obj);
        } catch (Exception e) {
            log.error("[Webhook] Serialization failed", e);
            return "{\"error\": \"Serialization failed\"}";
        }
    }
}
