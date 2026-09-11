package com.fastkesh.it;

import com.fastkesh.entity.AccountType;
import com.fastkesh.entity.AgentProfile;
import com.fastkesh.entity.AgentStatus;
import com.fastkesh.entity.LedgerEntryType;
import com.fastkesh.entity.Merchant;
import com.fastkesh.entity.MerchantStatus;
import com.fastkesh.entity.FxRate;
import com.fastkesh.repository.AgentProfileRepository;
import com.fastkesh.repository.FxRateRepository;
import com.fastkesh.repository.MerchantRepository;
import com.fastkesh.entity.SystemUser;
import com.fastkesh.repository.PayoutRequestRepository;
import com.fastkesh.repository.SystemUserRepository;
import com.fastkesh.repository.TransactionRepository;
import com.fastkesh.repository.WalletSightingRepository;
import com.fastkesh.service.ApiKeyService;
import com.fastkesh.service.LedgerService;
import com.fastkesh.service.MatchingEngine;
import com.fastkesh.service.PayoutService;
import com.fastkesh.service.WebhookRetryService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Import;
import org.springframework.data.redis.connection.RedisConnectionFactory;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

import java.math.BigDecimal;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.Statement;
import java.util.Map;
import java.util.UUID;

/**
 * Base for the full-pipeline integration tests. One real Spring context on a
 * random port, against a throwaway {@code atomicswap_it} database on the local
 * Postgres (dropped + recreated once per JVM, then Flyway-migrated) and Redis
 * logical DB 1. {@link LocalInfraCondition} skips the whole test when that stack
 * isn't reachable.
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("it")
@ExtendWith(LocalInfraCondition.class)
@Import({WebhookSink.class, ItSecurityConfig.class})
public abstract class AbstractPipelineIT {

    static final String IT_DB = "atomicswap_it";
    private static volatile boolean dbRecreated = false;

    @DynamicPropertySource
    static void properties(DynamicPropertyRegistry registry) {
        String host = DotEnv.getOr("IT_DB_HOST", "localhost");
        String port = DotEnv.getOr("IT_DB_PORT", "5432");
        String user = DotEnv.get("DB_USERNAME");
        String pass = DotEnv.get("DB_PASSWORD");

        recreateDatabaseOnce(host, port, user, pass);

        registry.add("spring.datasource.url", () -> "jdbc:postgresql://" + host + ":" + port + "/" + IT_DB);
        registry.add("spring.datasource.username", () -> user);
        registry.add("spring.datasource.password", () -> pass);
        registry.add("spring.data.redis.database", () -> "1");

        // Schema comes from the JPA entities, NOT Flyway: the migration chain does
        // not apply to an empty DB (V14 seeds merchant_profiles.api_key_hash, which
        // no migration creates). Repairing the chain is tracked separately; this
        // test targets the application pipeline, so an entity-generated schema fits.
        registry.add("spring.flyway.enabled", () -> "false");
        registry.add("spring.jpa.hibernate.ddl-auto", () -> "create");

        registry.add("app.jwt.secret", () -> "integration-test-jwt-secret-integration-test-jwt-secret");
        registry.add("app.internal.sms-gateway-secret", () -> DotEnv.getOr("SMS_GATEWAY_SECRET", "it-internal-secret"));
        registry.add("app.payment-page.base-url", () -> "http://localhost:8080/pay");

        // Settlements confirm immediately in the test (mock Tron), and exercise the
        // official-rail matching branch.
        registry.add("app.crypto.tron.mode", () -> "mock");
        registry.add("app.crypto.tron.mock-confirm-after-seconds", () -> "0");
        registry.add("app.crypto.settlement.auto-approve-below-usd", () -> "200");
        registry.add("app.provider.bkash.mode", () -> "mock");
        registry.add("app.provider.bkash.enabled", () -> "true");
        registry.add("app.payments.trust-customer-confirm", () -> "false");
        // The webhook sink lives on localhost; production refuses private targets.
        registry.add("app.webhook.allow-private-targets", () -> "true");
    }

    private static synchronized void recreateDatabaseOnce(String host, String port, String user, String pass) {
        if (dbRecreated) return;
        String adminUrl = "jdbc:postgresql://" + host + ":" + port + "/postgres";
        try (Connection c = DriverManager.getConnection(adminUrl, user, pass);
             Statement st = c.createStatement()) {
            st.execute("DROP DATABASE IF EXISTS " + IT_DB + " WITH (FORCE)");
            st.execute("CREATE DATABASE " + IT_DB);
        } catch (Exception e) {
            throw new IllegalStateException("Could not (re)create the " + IT_DB + " database: " + e.getMessage(), e);
        }
        dbRecreated = true;
    }

    // ── Autowired collaborators ─────────────────────────────────────────────

    @LocalServerPort protected int port;
    @Autowired protected TestRestTemplate rest;
    @Autowired protected MerchantRepository merchantRepo;
    @Autowired protected AgentProfileRepository agentRepo;
    @Autowired protected TransactionRepository txnRepo;
    @Autowired protected WalletSightingRepository sightingRepo;
    @Autowired protected PayoutRequestRepository payoutRepo;
    @Autowired protected FxRateRepository fxRateRepo;
    @Autowired protected LedgerService ledgerService;
    @Autowired protected MatchingEngine matchingEngine;
    @Autowired protected PayoutService payoutService;
    @Autowired protected WebhookRetryService webhookRetryService;
    @Autowired protected ApiKeyService apiKeyService;
    @Autowired protected RedisConnectionFactory redisConnectionFactory;
    @Autowired protected JdbcTemplate jdbc;
    @Autowired protected WebhookSink webhookSink;
    @Autowired protected SystemUserRepository userRepo;
    @Autowired protected PasswordEncoder passwordEncoder;

    private static final String TRUNCATE = "TRUNCATE transactions, wallet_sightings, payout_requests, "
            + "ledger_entries, agent_commissions, merchant_settlement_config, webhook_deliveries, "
            + "merchant_profiles, agent_profiles, system_users, user_sessions RESTART IDENTITY CASCADE";

    @BeforeEach
    void resetState() {
        // Entity-generated schema stays; wipe every row the previous test wrote.
        jdbc.execute(TRUNCATE);
        try (var conn = redisConnectionFactory.getConnection()) {
            conn.serverCommands().flushDb();
        }
        seedBdtFxRate();
        webhookSink.clear();
        // java.net.http client: the default HttpURLConnection throws on a 401 to a
        // POST with a body instead of returning it, and several tests assert 401s.
        rest.getRestTemplate().setRequestFactory(new JdkClientHttpRequestFactory());
    }

    /** V1 normally seeds this; with Flyway off the test provides it. */
    private void seedBdtFxRate() {
        fxRateRepo.deleteAll();
        FxRate bdt = new FxRate();
        bdt.setCurrency("BDT");
        bdt.setBaseRate(new BigDecimal("110.000000"));
        bdt.setSpread(new BigDecimal("2.000000"));
        bdt.setActive(true);
        bdt.setUpdatedBy("it");
        fxRateRepo.save(bdt);
    }

    // ── Seed helpers ───────────────────────────────────────────────────────

    protected record MerchantCtx(UUID id, String apiKey, String webhookSecret, String webhookUrl) {}

    protected MerchantCtx seedMerchant() {
        String apiKey = apiKeyService.generatePlainKey(false);
        String secret = "whsec_it_" + UUID.randomUUID().toString().replace("-", "");
        String hookUrl = "http://localhost:" + port + WebhookSink.PATH;

        Merchant m = new Merchant();
        m.setBusinessName("IT Merchant");
        m.setContactEmail("it-" + UUID.randomUUID() + "@fastkesh.test");
        m.setCountryCode("BD");
        m.setCurrency("USD");
        m.setStatus(MerchantStatus.ACTIVE);
        m.setKycVerified(true);
        m.setApiKey(apiKey);
        m.setApiKeyHash(apiKeyService.hashKey(apiKey));
        m.setApiKeyPrefix(apiKeyService.getPrefix(apiKey));
        m.setWebhookUrl(hookUrl);
        m.setWebhookSecret(secret);
        m.setCommissionRate(new BigDecimal("90.00"));
        m = merchantRepo.save(m);
        return new MerchantCtx(m.getId(), apiKey, secret, hookUrl);
    }

    protected record AgentCtx(UUID id, String phone) {}

    protected AgentCtx seedAgent(String phone, BigDecimal usdFloat) {
        return seedAgent(phone, usdFloat, "it-" + UUID.randomUUID() + "@agents.fastkesh.test");
    }

    protected AgentCtx seedAgent(String phone, BigDecimal usdFloat, String email) {
        AgentProfile a = new AgentProfile();
        a.setFullName("IT Agent");
        a.setEmail(email);
        a.setPhone(phone);
        a.setCountryCode("BD");
        a.setSupportedCurrency("BDT");
        a.setStatus(AgentStatus.ACTIVE);
        a.setSuccessScore(new BigDecimal("1.00"));
        a.setCommissionRate(new BigDecimal("3.00"));
        a.setLastHeartbeat(java.time.LocalDateTime.now());
        a = agentRepo.save(a);
        // Give the agent USD float so AgentMatchingService will assign them.
        ledgerService.postManualEntry(a.getId().toString(), "USD", usdFloat,
                LedgerEntryType.CREDIT, AccountType.AGENT, "IT float seed");
        return new AgentCtx(a.getId(), phone);
    }

    /** Portal login row for {@code email} with the given role (MERCHANT / AGENT / SUPER_ADMIN …). */
    protected void createLogin(String email, String role, String password) {
        SystemUser u = new SystemUser();
        u.setEmail(email);
        u.setFullName(role + " " + email);
        u.setRole(role);
        u.setPasswordHash(passwordEncoder.encode(password));
        userRepo.save(u);
    }

    /** Real portal login over HTTP; returns the bearer JWT. */
    @SuppressWarnings("unchecked")
    protected String login(String email, String password, String role) {
        ResponseEntity<Map> res = rest.postForEntity(base() + "/api/auth/login",
                Map.of("email", email, "password", password, "requiredRole", role), Map.class);
        if (!res.getStatusCode().is2xxSuccessful() || res.getBody() == null || res.getBody().get("token") == null) {
            throw new IllegalStateException("login failed for " + email + ": " + res.getStatusCode() + " " + res.getBody());
        }
        return (String) res.getBody().get("token");
    }

    protected HttpHeaders bearer(String jwt) {
        HttpHeaders h = new HttpHeaders();
        h.setBearerAuth(jwt);
        h.set("Content-Type", "application/json");
        return h;
    }

    protected HttpHeaders apiKeyAuth(String apiKey) {
        HttpHeaders h = new HttpHeaders();
        h.setBearerAuth(apiKey);
        h.set("Content-Type", "application/json");
        return h;
    }

    protected String base() {
        return "http://localhost:" + port;
    }
}
