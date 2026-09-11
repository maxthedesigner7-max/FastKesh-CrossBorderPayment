package com.fastkesh.it;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * A merchant's secret API key authenticates money movement. It is stored only as
 * a hash and appears in exactly one response: the one that generated it.
 */
class SecretsNotExposedIT extends AbstractPipelineIT {

    @Test
    void theSecretKeyIsNeverReadBackAndRollingItRevokesTheOldOne() {
        MerchantCtx merchant = seedMerchant();
        String email = merchantRepo.findById(merchant.id()).orElseThrow().getContactEmail();

        // Not in the database…
        Integer plaintextRows = jdbc.queryForObject(
                "SELECT count(*) FROM information_schema.columns WHERE table_name = 'merchant_profiles' AND column_name = 'api_key'",
                Integer.class);
        if (plaintextRows != null && plaintextRows > 0) {
            assertThat(jdbc.queryForObject("SELECT count(*) FROM merchant_profiles WHERE api_key IS NOT NULL", Integer.class))
                    .isZero();
        }

        // …not in the admin merchant list…
        createLogin("keys-admin@fastkesh.test", "SUPER_ADMIN", "keys-admin-pw-12");
        String admin = login("keys-admin@fastkesh.test", "keys-admin-pw-12", "SUPER_ADMIN");
        ResponseEntity<String> list = rest.exchange(base() + "/api/admin/merchants", HttpMethod.GET,
                new HttpEntity<>(bearer(admin)), String.class);
        assertThat(list.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(list.getBody()).contains(merchant.id().toString()).doesNotContain(merchant.apiKey());

        // …and not in the merchant's own config — only the prefix.
        createLogin(email, "MERCHANT", "merchant-pw-12345");
        String mjwt = login(email, "merchant-pw-12345", "MERCHANT");
        ResponseEntity<Map> config = rest.exchange(base() + "/api/merchant/api-config", HttpMethod.GET,
                new HttpEntity<>(bearer(mjwt)), Map.class);
        assertThat(config.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(config.getBody()).doesNotContainKey("apiKey");
        assertThat((String) config.getBody().get("apiKeyPrefix")).startsWith("sk_live_");
        assertThat(config.getBody().toString()).doesNotContain(merchant.apiKey());

        // Rolling the key returns the new secret once; the old one stops working.
        ResponseEntity<Map> rolled = rest.exchange(base() + "/api/merchant/api-key/regenerate", HttpMethod.POST,
                new HttpEntity<>(Map.of(), bearer(mjwt)), Map.class);
        assertThat(rolled.getStatusCode()).isEqualTo(HttpStatus.OK);
        String newKey = (String) rolled.getBody().get("apiKey");
        assertThat(newKey).startsWith("sk_").isNotEqualTo(merchant.apiKey());

        assertThat(rest.exchange(base() + "/api/v1/balance", HttpMethod.GET,
                new HttpEntity<>(apiKeyAuth(newKey)), String.class).getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(rest.exchange(base() + "/api/v1/balance", HttpMethod.GET,
                new HttpEntity<>(apiKeyAuth(merchant.apiKey())), String.class).getStatusCode().value()).isIn(401, 403);

        ResponseEntity<String> after = rest.exchange(base() + "/api/admin/merchants", HttpMethod.GET,
                new HttpEntity<>(bearer(admin)), String.class);
        assertThat(after.getBody()).doesNotContain(newKey);
    }
}
