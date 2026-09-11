package com.fastkesh.it;

import com.fastkesh.entity.SystemUser;
import dev.samstevens.totp.code.DefaultCodeGenerator;
import dev.samstevens.totp.secret.DefaultSecretGenerator;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

/** Sign-in and account-security endpoints must not be guessable or hijackable with a session alone. */
class AuthHardeningIT extends AbstractPipelineIT {

    private ResponseEntity<Map> attempt(String email, String password, String role, String mfaCode, String userAgent) {
        HttpHeaders h = new HttpHeaders();
        h.set("Content-Type", "application/json");
        if (userAgent != null) h.set("User-Agent", userAgent);
        Map<String, String> body = mfaCode == null
                ? Map.of("email", email, "password", password, "requiredRole", role)
                : Map.of("email", email, "password", password, "requiredRole", role, "mfaCode", mfaCode);
        return rest.exchange(base() + "/api/auth/login", HttpMethod.POST, new HttpEntity<>(body, h), Map.class);
    }

    @Test
    void repeatedWrongPasswordsLockTheAccountEvenAgainstTheRightOne() {
        createLogin("brute@fastkesh.test", "MERCHANT", "correct-horse-battery");

        for (int i = 0; i < 5; i++) {
            assertThat(attempt("brute@fastkesh.test", "guess-" + i, "MERCHANT", null, null).getStatusCode())
                    .isEqualTo(HttpStatus.UNAUTHORIZED);
        }
        ResponseEntity<Map> locked = attempt("brute@fastkesh.test", "correct-horse-battery", "MERCHANT", null, null);
        assertThat(locked.getStatusCode()).isEqualTo(HttpStatus.TOO_MANY_REQUESTS);
        assertThat(locked.getHeaders().getFirst("Retry-After")).isNotBlank();
        assertThat((String) locked.getBody().get("message")).contains("Too many failed sign-in attempts");

        // Once the window passes (simulated by clearing Redis) the right password works again.
        try (var conn = redisConnectionFactory.getConnection()) { conn.serverCommands().flushDb(); }
        assertThat(attempt("brute@fastkesh.test", "correct-horse-battery", "MERCHANT", null, null).getStatusCode())
                .isEqualTo(HttpStatus.OK);
    }

    @Test
    void twoFactorCodesCountTowardsTheLockout() throws Exception {
        String secret = new DefaultSecretGenerator().generate();
        createLogin("mfa-brute@fastkesh.test", "AGENT", "agent-password-123");
        SystemUser u = userRepo.findByEmail("mfa-brute@fastkesh.test").orElseThrow();
        u.setTwoFactorEnabled(true);
        u.setTwoFactorSecret(secret);
        userRepo.save(u);

        assertThat(attempt("mfa-brute@fastkesh.test", "agent-password-123", "AGENT", null, null).getStatusCode())
                .isEqualTo(HttpStatus.ACCEPTED); // 2FA challenge
        for (int i = 0; i < 5; i++) {
            attempt("mfa-brute@fastkesh.test", "agent-password-123", "AGENT", String.format("%06d", i), null);
        }
        String good = currentCode(secret);
        assertThat(attempt("mfa-brute@fastkesh.test", "agent-password-123", "AGENT", good, null).getStatusCode())
                .isEqualTo(HttpStatus.TOO_MANY_REQUESTS);
    }

    @Test
    void twoFactorCannotBeReplacedOrTurnedOffWithoutACurrentCode() throws Exception {
        String secret = new DefaultSecretGenerator().generate();
        createLogin("mfa-owner@fastkesh.test", "MERCHANT", "merchant-password-1");
        SystemUser u = userRepo.findByEmail("mfa-owner@fastkesh.test").orElseThrow();
        u.setTwoFactorEnabled(true);
        u.setTwoFactorSecret(secret);
        userRepo.save(u);
        String jwt = (String) attempt("mfa-owner@fastkesh.test", "merchant-password-1", "MERCHANT", currentCode(secret), null)
                .getBody().get("token");

        // Setup while on would silently swap the secret out from under the owner.
        assertThat(rest.exchange(base() + "/api/user/mfa/setup", HttpMethod.POST, new HttpEntity<>(Map.of(), bearer(jwt)), Map.class)
                .getStatusCode()).isEqualTo(HttpStatus.CONFLICT);
        assertThat(userRepo.findByEmail("mfa-owner@fastkesh.test").orElseThrow().getTwoFactorSecret()).isEqualTo(secret);

        // Disable needs a code.
        assertThat(rest.exchange(base() + "/api/user/mfa/disable", HttpMethod.POST, new HttpEntity<>(Map.of(), bearer(jwt)), Map.class)
                .getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
        assertThat(userRepo.findByEmail("mfa-owner@fastkesh.test").orElseThrow().isTwoFactorEnabled()).isTrue();

        assertThat(rest.exchange(base() + "/api/user/mfa/disable", HttpMethod.POST,
                new HttpEntity<>(Map.of("code", currentCode(secret)), bearer(jwt)), Map.class).getStatusCode())
                .isEqualTo(HttpStatus.OK);
        assertThat(userRepo.findByEmail("mfa-owner@fastkesh.test").orElseThrow().isTwoFactorEnabled()).isFalse();
    }

    @Test
    void changingThePasswordSignsOutEveryOtherSession() {
        createLogin("sessions@fastkesh.test", "MERCHANT", "first-password-123");
        String laptop = (String) attempt("sessions@fastkesh.test", "first-password-123", "MERCHANT", null, "laptop").getBody().get("token");
        String phone = (String) attempt("sessions@fastkesh.test", "first-password-123", "MERCHANT", null, "phone").getBody().get("token");

        assertThat(rest.exchange(base() + "/api/user/security/change-password", HttpMethod.POST,
                new HttpEntity<>(Map.of("currentPassword", "first-password-123", "newPassword", "second-password-456"), bearer(laptop)),
                Map.class).getStatusCode()).isEqualTo(HttpStatus.OK);

        assertThat(rest.exchange(base() + "/api/user/profile", HttpMethod.GET, new HttpEntity<>(bearer(laptop)), String.class)
                .getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(rest.exchange(base() + "/api/user/profile", HttpMethod.GET, new HttpEntity<>(bearer(phone)), String.class)
                .getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
    }

    @Test
    void aTemporaryPasswordOnlyUnlocksTheChangePasswordScreen() {
        createLogin("temp@fastkesh.test", "MERCHANT", "temporary-pw-0001");
        SystemUser u = userRepo.findByEmail("temp@fastkesh.test").orElseThrow();
        u.setMustChangePassword(true);
        userRepo.save(u);

        ResponseEntity<Map> signIn = attempt("temp@fastkesh.test", "temporary-pw-0001", "MERCHANT", null, null);
        assertThat(signIn.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(((Map<?, ?>) signIn.getBody().get("user")).get("mustChangePassword")).isEqualTo(true);
        String jwt = (String) signIn.getBody().get("token");

        // Anything but "who am I" and "change it" is refused by the API itself.
        ResponseEntity<Map> blocked = rest.exchange(base() + "/api/merchant/balances", HttpMethod.GET,
                new HttpEntity<>(bearer(jwt)), Map.class);
        assertThat(blocked.getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN);
        assertThat(blocked.getBody().get("error")).isEqualTo("PASSWORD_CHANGE_REQUIRED");
        assertThat(rest.exchange(base() + "/api/auth/me", HttpMethod.GET, new HttpEntity<>(bearer(jwt)), Map.class)
                .getBody().get("mustChangePassword")).isEqualTo(true);

        assertThat(rest.exchange(base() + "/api/user/security/change-password", HttpMethod.POST,
                new HttpEntity<>(Map.of("currentPassword", "temporary-pw-0001", "newPassword", "my-own-password-42"), bearer(jwt)),
                Map.class).getStatusCode()).isEqualTo(HttpStatus.OK);

        assertThat(rest.exchange(base() + "/api/merchant/balances", HttpMethod.GET, new HttpEntity<>(bearer(jwt)), Map.class)
                .getStatusCode()).isNotEqualTo(HttpStatus.FORBIDDEN);
    }

    private static String currentCode(String secret) throws Exception {
        long bucket = Math.floorDiv(System.currentTimeMillis() / 1000, 30);
        return new DefaultCodeGenerator().generate(secret, bucket);
    }
}
