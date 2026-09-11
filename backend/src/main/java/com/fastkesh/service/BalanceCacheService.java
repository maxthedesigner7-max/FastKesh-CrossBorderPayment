package com.fastkesh.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.Duration;

/**
 * BalanceCacheService — Redis-backed float balance cache.
 *
 * Strategy: Redis (fast) Ledger (source of truth) 0.00 (default)
 *
 * Why cache? The liquidity check (does the agent have enough float?)
 * happens before EVERY transaction assignment. At scale, this is
 * thousands of reads per second. Redis handles it in ~1ms vs ~20ms for DB.
 *
 * Fail-soft: the ledger is the source of truth, so a Redis outage degrades to
 * ledger reads instead of failing money movement.
 */
@Service
public class BalanceCacheService {

    private static final Logger log = LoggerFactory.getLogger(BalanceCacheService.class);
    private static final String KEY_PREFIX = "balance:";

    private final StringRedisTemplate redisTemplate;
    private final long ttlSeconds;

    public BalanceCacheService(StringRedisTemplate redisTemplate,
                               @Value("${app.redis.balance-ttl-seconds:300}") long ttlSeconds) {
        this.redisTemplate = redisTemplate;
        this.ttlSeconds = ttlSeconds;
    }

    /**
     * Get cached balance for (accountId, currency).
     * Returns null if not in cache (caller falls back to ledger).
     */
    public BigDecimal getBalance(String accountId, String currency) {
        String key = buildKey(accountId, currency);
        String value;
        try {
            value = redisTemplate.opsForValue().get(key);
        } catch (RuntimeException e) {
            log.warn("[Cache] read failed for {} — falling back to the ledger: {}", key, e.getMessage());
            return null;
        }
        if (value == null) {
            log.debug("[Cache] MISS: {}", key);
            return null;
        }
        log.debug("[Cache] HIT: {} = {}", key, value);
        return new BigDecimal(value);
    }

    /**
     * Update the cached balance. Called after every ledger entry is posted.
     */
    public void updateBalance(String accountId, String currency, BigDecimal newBalance) {
        String key = buildKey(accountId, currency);
        try {
            redisTemplate.opsForValue().set(key, newBalance.toPlainString(), Duration.ofSeconds(ttlSeconds));
            log.debug("[Cache] SET: {} = {}", key, newBalance);
        } catch (RuntimeException e) {
            log.warn("[Cache] write failed for {}: {}", key, e.getMessage());
        }
    }

    /**
     * Evict a balance from cache (force ledger re-read on next access).
     */
    public void evict(String accountId, String currency) {
        String key = buildKey(accountId, currency);
        try {
            redisTemplate.delete(key);
            log.debug("[Cache] EVICT: {}", key);
        } catch (RuntimeException e) {
            log.warn("[Cache] evict failed for {}: {}", key, e.getMessage());
        }
    }

    private String buildKey(String accountId, String currency) {
        return KEY_PREFIX + accountId + ":" + currency;
    }
}
