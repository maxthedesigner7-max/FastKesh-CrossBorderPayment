package com.fastkesh.config;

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

/**
 * ApiKeyAuthFilter — Authenticates merchant requests by API key.
 *
 * Looks for "Authorization: Bearer sk_live_..." header.
 * Sets the merchant ID in the request attributes for downstream use.
 */
@Component
public class ApiKeyAuthFilter extends OncePerRequestFilter {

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

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response,
                                    FilterChain filterChain) throws ServletException, IOException {

        String authHeader = request.getHeader("Authorization");

        if (authHeader != null && authHeader.startsWith("Bearer ")) {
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

            merchantRepo.findByApiKeyHash(keyHash).ifPresentOrElse(merchant -> {
                logger.info("[Auth] Matched merchant: " + merchant.getBusinessName());
                // 1. IP Whitelisting Check
                // Use request.getRemoteAddr() as the authoritative client IP.
                // Only fall back to X-Forwarded-For when explicitly configured (e.g., behind a trusted reverse proxy).
                // Taking the first entry of X-Forwarded-For without knowing the proxy chain can be spoofed.
                String clientIp = resolveClientIp(request);

                String allowedIps = merchant.getAllowedIps();
                if (allowedIps != null && !allowedIps.isBlank()) {
                    boolean matched = false;
                    String[] whitelist = allowedIps.split(",");
                    for (String ip : whitelist) {
                        if (ip.trim().equals(clientIp)) {
                            matched = true;
                            break;
                        }
                    }
                    if (!matched) {
                        response.setStatus(403);
                        try {
                            response.getWriter().write("{\"error\": \"Forbidden: Unauthorized IP address (" + clientIp + ")\"}");
                        } catch (IOException e) {
                            logger.error("Error writing 403 response", e);
                        }
                        return;
                    }
                }

                // 2. Check Rate Limit (shared across instances — see RateLimitingService)
                if (!rateLimitingService.allow(keyHash)) {
                    response.setStatus(429); // Too Many Requests
                    response.setHeader("Retry-After", "1");
                    try {
                        response.getWriter().write("{\"error\": \"Rate limit exceeded ("
                                + rateLimitingService.limitPerSecond() + " requests per second). Try again in a second.\"}");
                    } catch (IOException e) {
                        logger.error("Error writing response", e);
                    }
                    return;
                }

                request.setAttribute("merchantId", merchant.getId().toString());
                request.setAttribute("merchant", merchant);

                UsernamePasswordAuthenticationToken auth = new UsernamePasswordAuthenticationToken(
                        merchant.getContactEmail(), null,
                        List.of(new SimpleGrantedAuthority("ROLE_MERCHANT")));
                SecurityContextHolder.getContext().setAuthentication(auth);
            }, () -> {
                logger.warn("[Auth] No merchant found for key prefix: " + displayPrefix);
            });

            // If we returned 429 or 403, don't continue the chain
            if (response.getStatus() == 429 || response.getStatus() == 403) return;
        }

        filterChain.doFilter(request, response);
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
