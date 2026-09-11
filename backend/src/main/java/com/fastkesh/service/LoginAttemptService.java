package com.fastkesh.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.util.Locale;
import java.util.Optional;

/**
 * Brute-force protection for portal sign-in.
 *
 * <p>Failed attempts — a wrong password <em>or</em> a wrong 2FA code — are
 * counted per account and per client IP in Redis over a sliding window. Past
 * the threshold the account (or IP) is refused until the window expires, so a
 * password list or the 10^6 TOTP space can't be walked. A successful sign-in
 * clears the account's counter.
 *
 * <p>Fail-open: if Redis is unreachable sign-in still works (logged), because
 * locking every user out is worse than briefly losing the throttle.
 */
@Service
@Slf4j
public class LoginAttemptService {

    private static final String ACCOUNT_KEY = "login:fail:acct:";
    private static final String IP_KEY = "login:fail:ip:";

    private final StringRedisTemplate redis;
    private final int maxPerAccount;
    private final int maxPerIp;
    private final Duration window;

    public LoginAttemptService(StringRedisTemplate redis,
                               @Value("${app.auth.login.max-failures-per-account:5}") int maxPerAccount,
                               @Value("${app.auth.login.max-failures-per-ip:30}") int maxPerIp,
                               @Value("${app.auth.login.lockout-minutes:15}") int lockoutMinutes) {
        this.redis = redis;
        this.maxPerAccount = maxPerAccount;
        this.maxPerIp = maxPerIp;
        this.window = Duration.ofMinutes(lockoutMinutes);
    }

    /** If sign-in for this account / IP is currently refused, how long until it is allowed again. */
    public Optional<Duration> blockedFor(String email, String ip) {
        try {
            Optional<Duration> acct = over(ACCOUNT_KEY + norm(email), maxPerAccount);
            return acct.isPresent() ? acct : over(IP_KEY + ip, maxPerIp);
        } catch (RuntimeException e) {
            log.warn("[Auth] login throttle unavailable (Redis): {}", e.getMessage());
            return Optional.empty();
        }
    }

    public void recordFailure(String email, String ip) {
        try {
            bump(ACCOUNT_KEY + norm(email));
            bump(IP_KEY + ip);
        } catch (RuntimeException e) {
            log.warn("[Auth] could not record failed login (Redis): {}", e.getMessage());
        }
    }

    public void recordSuccess(String email) {
        try {
            redis.delete(ACCOUNT_KEY + norm(email));
        } catch (RuntimeException e) {
            log.warn("[Auth] could not clear login counter (Redis): {}", e.getMessage());
        }
    }

    private Optional<Duration> over(String key, int max) {
        String v = redis.opsForValue().get(key);
        if (v == null || Long.parseLong(v) < max) return Optional.empty();
        Long ttl = redis.getExpire(key);
        return Optional.of(ttl != null && ttl > 0 ? Duration.ofSeconds(ttl) : window);
    }

    private void bump(String key) {
        Long n = redis.opsForValue().increment(key);
        // The window starts at the first failure. Re-arm a key that somehow lost
        // its TTL so it can never become a permanent lockout.
        if ((n != null && n == 1L) || Long.valueOf(-1L).equals(redis.getExpire(key))) {
            redis.expire(key, window);
        }
    }

    private static String norm(String email) {
        return email == null ? "" : email.trim().toLowerCase(Locale.ROOT);
    }
}
