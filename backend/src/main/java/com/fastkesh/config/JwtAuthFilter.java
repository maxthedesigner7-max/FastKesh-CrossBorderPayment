package com.fastkesh.config;

import com.fastkesh.service.JwtService;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.extern.slf4j.Slf4j;
import org.springframework.lang.NonNull;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

@Slf4j
@Component
public class JwtAuthFilter extends OncePerRequestFilter {

    private final JwtService jwtService;
    private final UserDetailsService userDetailsService;
    private final com.fastkesh.repository.UserSessionRepository sessionRepo;

    public JwtAuthFilter(JwtService jwtService, UserDetailsService userDetailsService,
                         com.fastkesh.repository.UserSessionRepository sessionRepo) {
        this.jwtService = jwtService;
        this.userDetailsService = userDetailsService;
        this.sessionRepo = sessionRepo;
    }

    @Override
    protected void doFilterInternal(
            @NonNull HttpServletRequest request,
            @NonNull HttpServletResponse response,
            @NonNull FilterChain filterChain
    ) throws ServletException, IOException {
        final String authHeader = request.getHeader("Authorization");
        final String jwt;
        final String userEmail;

        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            filterChain.doFilter(request, response);
            return;
        }

        jwt = authHeader.substring(7);

        // Skip JWT processing if this is a Merchant API Key
        if (jwt.startsWith("sk_live_") || jwt.startsWith("sk_test_")) {
            filterChain.doFilter(request, response);
            return;
        }
        try {
            userEmail = jwtService.extractUsername(jwt);

            if (userEmail != null && SecurityContextHolder.getContext().getAuthentication() == null) {
                UserDetails userDetails = this.userDetailsService.loadUserByUsername(userEmail);

                // A deactivated account is signed out at its next request — a token it
                // was issued earlier is worth nothing once an admin switches it off.
                if (userDetails instanceof FkUserDetails fk && !fk.isActive()) {
                    filterChain.doFilter(request, response);
                    return;
                }

                // Session Revocation Check
                String sessionId = jwtService.extractSessionId(jwt);
                if (sessionId != null) {
                    java.util.UUID sessionUuid = java.util.UUID.fromString(sessionId);
                    java.util.Optional<com.fastkesh.entity.UserSession> session = sessionRepo.findById(java.util.Objects.requireNonNull(sessionUuid));
                    if (session.isEmpty() || session.get().isRevoked()) {
                        // Session is revoked, block request
                        filterChain.doFilter(request, response);
                        return;
                    }
                    
                    // Update last active time — at most once a minute, not a DB write per request.
                    com.fastkesh.entity.UserSession s = session.get();
                    java.time.LocalDateTime now = java.time.LocalDateTime.now();
                    if (s.getLastActiveAt() == null || s.getLastActiveAt().isBefore(now.minusMinutes(1))) {
                        s.setLastActiveAt(now);
                        sessionRepo.save(s);
                    }
                    
                    request.setAttribute("sessionId", sessionId);
                }

                if (jwtService.isTokenValid(jwt, userDetails)) {
                    // Still on a temporary (admin-issued) password: the session can
                    // only be used to set a new one. Enforced here, not just in the UI,
                    // so a leaked temp password is useless against the API.
                    if (userDetails instanceof FkUserDetails fk && fk.isMustChangePassword()
                            && !allowedBeforePasswordChange(request)) {
                        response.setStatus(HttpServletResponse.SC_FORBIDDEN);
                        response.setContentType("application/json");
                        response.getWriter().write("{\"status\":403,\"error\":\"PASSWORD_CHANGE_REQUIRED\","
                                + "\"message\":\"Set a new password to continue.\"}");
                        return;
                    }
                    UsernamePasswordAuthenticationToken authToken = new UsernamePasswordAuthenticationToken(
                            userDetails,
                            null,
                            userDetails.getAuthorities()
                    );
                    authToken.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
                    SecurityContextHolder.getContext().setAuthentication(authToken);
                }
            }
        } catch (Exception e) {
            log.debug("[JWT] Token validation failed — malformed or expired token. SecurityConfig handles access control. cause={}", e.getMessage());
        }

        filterChain.doFilter(request, response);
    }

    /** What a user on a temporary password may still call: who am I, and change it. */
    private static boolean allowedBeforePasswordChange(HttpServletRequest request) {
        String path = request.getRequestURI();
        return path.equals("/api/auth/me")
                || path.equals("/api/user/profile")
                || path.equals("/api/user/security/change-password");
    }
}
