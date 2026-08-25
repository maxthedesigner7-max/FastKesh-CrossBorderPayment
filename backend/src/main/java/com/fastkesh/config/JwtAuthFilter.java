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
                    
                    // Update last active time
                    com.fastkesh.entity.UserSession s = session.get();
                    s.setLastActiveAt(java.time.LocalDateTime.now());
                    sessionRepo.save(s);
                    
                    request.setAttribute("sessionId", sessionId);
                }

                if (jwtService.isTokenValid(jwt, userDetails)) {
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
}
