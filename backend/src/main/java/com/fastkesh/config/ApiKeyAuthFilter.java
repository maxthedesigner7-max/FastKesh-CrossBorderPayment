package com.fastkesh.config;

import com.fastkesh.entity.Merchant;
import com.fastkesh.entity.MerchantStatus;
import com.fastkesh.repository.MerchantRepository;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;
import java.util.Optional;

/**
 * ApiKeyAuthFilter — authenticates the merchant REST API ({@code /api/v1/**}) by
 * API key ({@code Authorization: Bearer sk_live_...}) and sets the merchant id in
 * the request attributes for downstream use.
 *
 * <p>A key is a server-to-server credential for {@code /api/v1/**} only. It grants
 * {@value #API_AUTHORITY}, which no other part of the API accepts — on the portal
 * APIs ({@code /api/merchant/**}), profile, sessions or MFA a key is not a
 * credential at all, so a leaked key cannot change the settlement wallet, the IP
 * allowlist or the key itself.
 *
 * <p>Only an ACTIVE merchant's key authenticates: before KYB approval, or while
 * suspended, the API answers 403.
 */
@Component
public class ApiKeyAuthFilter extends OncePerRequestFilter {

    /** The only authority an API key carries; {@code /api/v1/**} requires it. */
    public static final String API_AUTHORITY = "ROLE_MERCHANT_API";

    private static final String API_PREFIX = "/api/v1/";

    private final MerchantRepository merchantRepo;
    private final com.fastkesh.service.RateLimitingService rateLimitingService;
    private final com.fastkesh.service.ApiKeyService apiKeyService;

    public ApiKeyAuthFilter(MerchantRepository merchantRepo,
                            com.fastkesh.service.RateLimitingService rateLimitingService,
                            com.fastkesh.service.ApiKeyService apiKeyService) {
        this.merchantRepo = merchantRepo;
        this.rateLimitingService = rateLimitingService;
        this.apiKeyService = apiKeyService;
    }

    /** Keys authenticate the merchant API only; everywhere else this filter stands aside. */
    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        String path = request.getRequestURI().substring(request.getContextPath().length());
        return !path.startsWith(API_PREFIX);
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response,
                                    FilterChain filterChain) throws ServletException, IOException {

        String authHeader = request.getHeader("Authorization");
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            filterChain.doFilter(request, response);
            return;
        }
        String plainKey = authHeader.substring(7);

        // Only process if it looks like an API Key (sk_ or fk_ prefix)
        if (!plainKey.startsWith("sk_") && !plainKey.startsWith("fk_")) {
            filterChain.doFilter(request, response);
            return;
        }

        String keyHash = apiKeyService.hashKey(plainKey);

        // Never log the key or hash — log only the prefix for traceability
        String displayPrefix = apiKeyService.getPrefix(plainKey);
        logger.info("[Auth] API key auth attempt. prefix=" + displayPrefix);

        Optional<Merchant> found = merchantRepo.findByApiKeyHash(keyHash);
        if (found.isEmpty()) {
            // Unauthenticated: the security rules answer 401.
            logger.warn("[Auth] No merchant found for key prefix: " + displayPrefix);
            filterChain.doFilter(request, response);
            return;
        }
        Merchant merchant = found.get();
        logger.info("[Auth] Matched merchant: " + merchant.getBusinessName());

        // 1. IP allowlist. getRemoteAddr() is authoritative; X-Forwarded-For is only
        // trusted when the direct connection comes from a private/loopback address.
        String clientIp = resolveClientIp(request);
        String allowedIps = merchant.getAllowedIps();
        if (allowedIps != null && !allowedIps.isBlank()) {
            boolean matched = false;
            for (String ip : allowedIps.split(",")) {
                if (ip.trim().equals(clientIp)) {
                    matched = true;
                    break;
                }
            }
            if (!matched) {
                reject(response, 403, "{\"error\": \"Forbidden: Unauthorized IP address (" + clientIp + ")\"}");
                return;
            }
        }

        // 2. Only an ACTIVE merchant may use the API: not before FastKesh has verified
        // and activated it, not while it is suspended.
        if (merchant.getStatus() != MerchantStatus.ACTIVE) {
            reject(response, 403, merchant.getStatus() == MerchantStatus.SUSPENDED
                    ? "{\"error\": \"This merchant account is suspended. Contact FastKesh support.\"}"
                    : "{\"error\": \"This merchant account is not active yet. The API opens once FastKesh "
                            + "has verified and activated it.\"}");
            return;
        }

        // 3. Rate limit (shared across instances — see RateLimitingService)
        if (!rateLimitingService.allow(keyHash)) {
            response.setHeader("Retry-After", "1");
            reject(response, 429, "{\"error\": \"Rate limit exceeded ("
                    + rateLimitingService.limitPerSecond() + " requests per second). Try again in a second.\"}");
            return;
        }

        request.setAttribute("merchantId", merchant.getId().toString());
        request.setAttribute("merchant", merchant);

        UsernamePasswordAuthenticationToken auth = new UsernamePasswordAuthenticationToken(
                merchant.getContactEmail(), null, List.of(new SimpleGrantedAuthority(API_AUTHORITY)));
        SecurityContextHolder.getContext().setAuthentication(auth);

        filterChain.doFilter(request, response);
    }

    private void reject(HttpServletResponse response, int status, String json) {
        response.setStatus(status);
        response.setContentType("application/json");
        try {
            response.getWriter().write(json);
        } catch (IOException e) {
            logger.error("Error writing " + status + " response", e);
        }
    }

    /**
     * Resolves the real client IP address.
     * Trusts X-Forwarded-For only when the direct connection comes from a known private/loopback address
     * (i.e., the request arrived through a trusted reverse proxy).
     * This prevents external callers from spoofing their IP via the header.
     */
    private String resolveClientIp(HttpServletRequest request) {
        String remoteAddr = request.getRemoteAddr();
        // Only trust X-Forwarded-For if the immediate connection is from a private/loopback range
        if (isPrivateAddress(remoteAddr)) {
            String forwarded = request.getHeader("X-Forwarded-For");
            if (forwarded != null && !forwarded.isBlank()) {
                return forwarded.split(",")[0].trim();
            }
        }
        return remoteAddr;
    }

    private boolean isPrivateAddress(String ip) {
        if (ip == null) return false;
        if (ip.equals("::1") || ip.startsWith("127.") || ip.startsWith("10.") || ip.startsWith("192.168.")) {
            return true;
        }
        // RFC 1918: 172.16.0.0 – 172.31.255.255
        if (ip.startsWith("172.")) {
            String[] parts = ip.split("\\.");
            if (parts.length >= 2) {
                try {
                    int second = Integer.parseInt(parts[1]);
                    return second >= 16 && second <= 31;
                } catch (NumberFormatException ignored) {}
            }
        }
        return false;
    }
}
