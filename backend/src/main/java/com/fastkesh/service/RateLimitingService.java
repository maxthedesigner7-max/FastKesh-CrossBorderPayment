package com.fastkesh.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

import java.time.Duration;

/**
 * Per-API-key request limit for the merchant API.
 *
 * <p>A counter per key per second in Redis, so the limit is the same limit for
 * every application instance — an in-memory bucket let a caller have the full
 * allowance again on each server behind a load balancer.
 *
 * <p>Fail-open: if Redis is unreachable the request proceeds (logged). Dropping
 * paid-for API traffic because the limiter is down is worse than briefly
 * serving over the limit.
 */
@Service
@Slf4j
public class RateLimitingService {

    private static final String KEY_PREFIX = "ratelimit:api:";

    private final StringRedisTemplate redis;
    private final int perSecond;

    public RateLimitingService(StringRedisTemplate redis,
                               @Value("${app.api.rate-limit-per-second:10}") int perSecond) {
        this.redis = redis;
        this.perSecond = perSecond;
    }

    /** @return true if this call is within the limit for {@code apiKeyHash}. */
    public boolean allow(String apiKeyHash) {
        String key = KEY_PREFIX + apiKeyHash + ":" + (System.currentTimeMillis() / 1000);
        try {
            Long count = redis.opsForValue().increment(key);
            if (count == null) return true;
            if (count == 1L) redis.expire(key, Duration.ofSeconds(2)); // outlives its own second
            return count <= perSecond;
        } catch (RuntimeException e) {
            log.warn("[RateLimit] Redis unavailable, allowing the request: {}", e.getMessage());
            return true;
        }
    }

    /** Calls allowed per key per second. */
    public int limitPerSecond() {
        return perSecond;
    }
}
