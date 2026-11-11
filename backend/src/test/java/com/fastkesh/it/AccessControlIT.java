package com.fastkesh.it;

import com.fastkesh.entity.Merchant;
import com.fastkesh.entity.MerchantStatus;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.ResponseEntity;

import java.math.BigDecimal;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Who may do what. Each test reproduces an access hole and fails on the code
 * before the fix:
 * <ul>
 *   <li>a merchant API key opened the whole merchant portal API — settlement
 *       wallet, IP allowlist, key roll — and the user profile / MFA endpoints;</li>
 *   <li>a SUSPENDED merchant's key, and an un-reviewed (PENDING) merchant, could
 *       take live payments;</li>
 *   <li>externalId was unique platform-wide: a second merchant reusing an order
 *       id got the first merchant's payment and checkout link back;</li>
 *   <li>a deactivated account kept working until its token expired;</li>
 *   <li>an ADMIN could reset a SUPER_ADMIN's password (and receive it), deactivate
 *       or demote administrators, and promote logins to ADMIN — directly, or by
 *       pointing a merchant's / agent's email at a staff login and resetting that.</li>
 * </ul>
 */
class AccessControlIT extends AbstractPipelineIT {

    private static final String TRON_ADDR = "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t";

    private int status(HttpMethod method, String path, Object body, HttpHeaders headers) {
        return rest.exchange(base() + path, method, new HttpEntity<>(body, headers), String.class)
                .getStatusCode().value();
    }

    private ResponseEntity<Map> createPayment(MerchantCtx merchant, String externalId, double usd) {
        return rest.exchange(base() + "/api/v1/payments", HttpMethod.POST,
                new HttpEntity<>(Map.of("externalId", externalId, "amount", usd, "targetCurrency", "BDT"),
                        apiKeyAuth(merchant.apiKey())), Map.class);
    }

    private void setStatus(MerchantCtx merchant, MerchantStatus status) {
        Merchant m = merchantRepo.findById(merchant.id()).orElseThrow();
        m.setStatus(status);
        merchantRepo.save(m);
    }

    private String emailOf(MerchantCtx merchant) {
        return merchantRepo.findById(merchant.id()).orElseThrow().getContactEmail();
    }

    private UUID userId(String email) {
        return userRepo.findByEmail(email).orElseThrow().getId();
    }

    // ── API keys ────────────────────────────────────────────────────────────

    @Test
    void anApiKeyIsNotAPortalCredential() {
        MerchantCtx merchant = seedMerchant();
        HttpHeaders key = apiKeyAuth(merchant.apiKey());

        // Each of these answered 200 to the API key alone.
        assertThat(status(HttpMethod.GET, "/api/merchant/api-config", null, key)).isEqualTo(401);
        assertThat(status(HttpMethod.PUT, "/api/merchant/crypto-settlements/config",
                Map.of("address", "TAttackerAttackerAttackerAttacker11"), key)).isEqualTo(401);
        assertThat(status(HttpMethod.POST, "/api/merchant/security/ips", Map.of("allowedIps", ""), key)).isEqualTo(401);
        assertThat(status(HttpMethod.POST, "/api/merchant/api-key/regenerate", Map.of(), key)).isEqualTo(401);
        assertThat(status(HttpMethod.GET, "/api/user/profile", null, key)).isEqualTo(401);
        assertThat(status(HttpMethod.POST, "/api/user/mfa/setup", Map.of(), key)).isEqualTo(401);
        assertThat(status(HttpMethod.GET, "/api/auth/sessions", null, key)).isEqualTo(401);

        // Nothing changed, and the key still works where it belongs.
        assertThat(jdbc.queryForObject("SELECT count(*) FROM merchant_settlement_config WHERE merchant_id = ?",
                Long.class, merchant.id())).isZero();
        assertThat(status(HttpMethod.GET, "/api/v1/balance", null, key)).isEqualTo(200);
    }

    @Test
    void aPortalSessionIsNotAnApiCredential() {
        MerchantCtx merchant = seedMerchant();
        createLogin(emailOf(merchant), "MERCHANT", "portal-only-pw-12");
        String jwt = login(emailOf(merchant), "portal-only-pw-12", "MERCHANT");

        assertThat(status(HttpMethod.GET, "/api/v1/balance", null, bearer(jwt))).isEqualTo(403);
    }

    // ── merchant status ─────────────────────────────────────────────────────

    @Test
    void onlyAnActiveMerchantMovesMoney() {
        seedAgent("+8801711000601", new BigDecimal("5000"));
        MerchantCtx merchant = seedMerchant();

        setStatus(merchant, MerchantStatus.SUSPENDED);
        ResponseEntity<Map> suspended = createPayment(merchant, "susp-" + System.nanoTime(), 10.00);
        assertThat(suspended.getStatusCode().value()).isEqualTo(403);
        assertThat(String.valueOf(suspended.getBody().get("error"))).contains("suspended");
        assertThat(status(HttpMethod.GET, "/api/v1/balance", null, apiKeyAuth(merchant.apiKey()))).isEqualTo(403);

        // Not yet reviewed (e.g. self-signed-up through the public apply form).
        setStatus(merchant, MerchantStatus.PENDING);
        assertThat(createPayment(merchant, "pend-" + System.nanoTime(), 10.00).getStatusCode().value()).isEqualTo(403);

        // Nor through the portal, where a PENDING merchant can sign in to finish KYB.
        createLogin(emailOf(merchant), "MERCHANT", "pending-merchant-pw1");
        HttpHeaders portal = bearer(login(emailOf(merchant), "pending-merchant-pw1", "MERCHANT"));
        assertThat(status(HttpMethod.POST, "/api/merchant/transactions/initiate",
                Map.of("usdAmount", 10, "targetCurrency", "BDT"), portal)).isEqualTo(403);
        assertThat(status(HttpMethod.POST, "/api/merchant/crypto-settlements",
                Map.of("amount", 20, "address", TRON_ADDR), portal)).isEqualTo(403);
        assertThat(status(HttpMethod.POST, "/api/merchant/withdrawals",
                Map.of("amount", 1000, "accountName", "Customer", "accountNumber", "01700000000", "bankName", "bKash"),
                portal)).isEqualTo(403);
        assertThat(txnRepo.count()).isZero();
        assertThat(payoutRepo.count()).isZero();

        // Activation opens it.
        setStatus(merchant, MerchantStatus.ACTIVE);
        assertThat(createPayment(merchant, "live-" + System.nanoTime(), 10.00).getStatusCode().value()).isEqualTo(201);
    }

    // ── externalId ──────────────────────────────────────────────────────────

    @Test
    void anExternalIdBelongsToTheMerchantThatSentIt() {
        seedAgent("+8801711000602", new BigDecimal("5000"));
        MerchantCtx a = seedMerchant();
        MerchantCtx b = seedMerchant();

        Map<?, ?> paymentA = createPayment(a, "order-1001", 25.00).getBody();
        ResponseEntity<Map> createdB = createPayment(b, "order-1001", 99.00);

        assertThat(createdB.getStatusCode().value()).isEqualTo(201);
        Map<?, ?> paymentB = createdB.getBody();
        assertThat(paymentB.get("paymentId")).isNotEqualTo(paymentA.get("paymentId"));
        assertThat(paymentB.get("paymentPageUrl")).isNotEqualTo(paymentA.get("paymentPageUrl"));
        assertThat(new BigDecimal(paymentB.get("usdAmount").toString())).isEqualByComparingTo("99");

        // Still idempotent within one merchant.
        assertThat(createPayment(a, "order-1001", 25.00).getBody().get("paymentId")).isEqualTo(paymentA.get("paymentId"));

        // Lookup by externalId finds the caller's own payment — and nobody else's.
        ResponseEntity<Map> byExternal = rest.exchange(base() + "/api/v1/payments/by-external/order-1001",
                HttpMethod.GET, new HttpEntity<>(apiKeyAuth(b.apiKey())), Map.class);
        assertThat(byExternal.getBody().get("paymentId")).isEqualTo(paymentB.get("paymentId"));
        MerchantCtx c = seedMerchant();
        assertThat(status(HttpMethod.GET, "/api/v1/payments/by-external/order-1001", null, apiKeyAuth(c.apiKey())))
                .isEqualTo(404);
    }

    // ── sessions ────────────────────────────────────────────────────────────

    @Test
    void deactivatingAnAccountEndsItsSessionImmediately() {
        createLogin("boss@fastkesh.test", "SUPER_ADMIN", "boss-password-123");
        createLogin("staff@fastkesh.test", "ADMIN", "staff-password-123");
        String boss = login("boss@fastkesh.test", "boss-password-123", "SUPER_ADMIN");
        String staff = login("staff@fastkesh.test", "staff-password-123", "ADMIN");
        assertThat(status(HttpMethod.GET, "/api/admin/merchants", null, bearer(staff))).isEqualTo(200);

        assertThat(status(HttpMethod.PUT, "/api/admin/users/" + userId("staff@fastkesh.test"),
                Map.of("active", false), bearer(boss))).isEqualTo(200);

        assertThat(status(HttpMethod.GET, "/api/admin/merchants", null, bearer(staff))).isEqualTo(401);
        assertThat(status(HttpMethod.GET, "/api/auth/me", null, bearer(staff))).isEqualTo(401);
    }

    // ── administrator accounts ──────────────────────────────────────────────

    @Test
    void anAdminCannotTakeOverOrLockOutAnAdministrator() {
        createLogin("root@fastkesh.test", "SUPER_ADMIN", "root-password-123");
        createLogin("root2@fastkesh.test", "SUPER_ADMIN", "root2-password-123"); // so "last SUPER_ADMIN" isn't what stops it
        createLogin("ops@fastkesh.test", "ADMIN", "ops-password-1234");
        createLogin("ops2@fastkesh.test", "ADMIN", "ops2-password-1234");
        createLogin("shop@fastkesh.test", "MERCHANT", "shop-password-123");
        HttpHeaders ops = bearer(login("ops@fastkesh.test", "ops-password-1234", "ADMIN"));

        assertThat(status(HttpMethod.POST, "/api/admin/users/" + userId("root@fastkesh.test") + "/reset-password",
                Map.of(), ops)).isEqualTo(403);
        assertThat(status(HttpMethod.POST, "/api/admin/users/" + userId("ops2@fastkesh.test") + "/reset-password",
                Map.of(), ops)).isEqualTo(403);
        assertThat(status(HttpMethod.PUT, "/api/admin/users/" + userId("root@fastkesh.test"),
                Map.of("active", false), ops)).isEqualTo(403);
        assertThat(status(HttpMethod.PUT, "/api/admin/users/" + userId("ops2@fastkesh.test"),
                Map.of("role", "MERCHANT"), ops)).isEqualTo(403);
        assertThat(status(HttpMethod.PUT, "/api/admin/users/" + userId("shop@fastkesh.test"),
                Map.of("role", "ADMIN"), ops)).isEqualTo(403);

        // Nothing changed: the SUPER_ADMIN still signs in with its own password.
        String root = login("root@fastkesh.test", "root-password-123", "SUPER_ADMIN");
        assertThat(userRepo.findByEmail("root@fastkesh.test").orElseThrow().isActive()).isTrue();
        assertThat(userRepo.findByEmail("ops2@fastkesh.test").orElseThrow().getRole()).isEqualTo("ADMIN");
        assertThat(userRepo.findByEmail("shop@fastkesh.test").orElseThrow().getRole()).isEqualTo("MERCHANT");

        // An ADMIN still manages merchant / agent logins; a SUPER_ADMIN manages everyone.
        assertThat(status(HttpMethod.POST, "/api/admin/users/" + userId("shop@fastkesh.test") + "/reset-password",
                Map.of(), ops)).isEqualTo(200);
        assertThat(status(HttpMethod.POST, "/api/admin/users/" + userId("ops2@fastkesh.test") + "/reset-password",
                Map.of(), bearer(root))).isEqualTo(200);
    }

    @Test
    void aMerchantOrAgentEmailCannotBePointedAtAStaffLogin() {
        createLogin("root@fastkesh.test", "SUPER_ADMIN", "root-password-123");
        createLogin("ops@fastkesh.test", "ADMIN", "ops-password-1234");
        HttpHeaders ops = bearer(login("ops@fastkesh.test", "ops-password-1234", "ADMIN"));
        MerchantCtx merchant = seedMerchant();           // no portal login of its own
        AgentCtx agent = seedAgent("+8801711000603", BigDecimal.ZERO);

        assertThat(status(HttpMethod.PUT, "/api/admin/merchants/" + merchant.id(),
                Map.of("contactEmail", "root@fastkesh.test"), ops)).isEqualTo(409);
        assertThat(status(HttpMethod.PUT, "/api/admin/agents/" + agent.id(),
                Map.of("email", "root@fastkesh.test"), ops)).isEqualTo(409);

        // Even a row that already points at a staff login can't reset it.
        jdbc.update("UPDATE merchant_profiles SET contact_email = 'root@fastkesh.test' WHERE id = ?", merchant.id());
        jdbc.update("UPDATE agent_profiles SET email = 'root@fastkesh.test' WHERE id = ?", agent.id());
        assertThat(status(HttpMethod.POST, "/api/admin/merchants/" + merchant.id() + "/reset-password",
                Map.of(), ops)).isEqualTo(403);
        assertThat(status(HttpMethod.POST, "/api/admin/agents/" + agent.id() + "/reset-password",
                Map.of(), ops)).isEqualTo(403);

        assertThat(login("root@fastkesh.test", "root-password-123", "SUPER_ADMIN")).isNotBlank();
    }
}
