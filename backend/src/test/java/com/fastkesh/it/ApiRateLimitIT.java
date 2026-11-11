package com.fastkesh.it;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import java.util.ArrayList;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * The merchant API limit is counted in Redis, so every instance shares one
 * allowance — an in-memory bucket handed each server behind a load balancer a
 * fresh one.
 */
class ApiRateLimitIT extends AbstractPipelineIT {

    private static final int LIMIT = 10; // app.api.rate-limit-per-second

    @Test
    void aKeyIsLimitedPerSecondAndSaysWhenToRetry() {
        MerchantCtx merchant = seedMerchant();
        List<Integer> statuses = new ArrayList<>();
        ResponseEntity<String> throttled = null;

        // The window is the wall-clock second, and a short burst can straddle two of
        // them (LIMIT + 4 calls could split 7/7 and never trip it). 2·LIMIT + 2 calls
        // over at most two windows put more than LIMIT in one of them, every time.
        for (int i = 0; i < 2 * LIMIT + 2; i++) {
            ResponseEntity<String> res = rest.exchange(base() + "/api/v1/balance", HttpMethod.GET,
                    new HttpEntity<>(apiKeyAuth(merchant.apiKey())), String.class);
            statuses.add(res.getStatusCode().value());
            if (res.getStatusCode().value() == 429) throttled = res;
        }

        assertThat(statuses).startsWith(200).contains(429);
        assertThat(throttled).isNotNull();
        assertThat(throttled.getHeaders().getFirst("Retry-After")).isEqualTo("1");
        assertThat(throttled.getBody()).contains("Rate limit exceeded");

        // The count lives in Redis, not in the process.
        try (var conn = redisConnectionFactory.getConnection()) {
            assertThat(conn.keyCommands().keys("ratelimit:api:*".getBytes())).isNotEmpty();
        }

        // A different merchant's key has its own allowance.
        MerchantCtx other = seedMerchant();
        assertThat(rest.exchange(base() + "/api/v1/balance", HttpMethod.GET,
                new HttpEntity<>(apiKeyAuth(other.apiKey())), String.class).getStatusCode())
                .isEqualTo(HttpStatus.OK);
    }
}
