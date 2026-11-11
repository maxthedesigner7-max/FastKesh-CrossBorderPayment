package com.fastkesh.config;

import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.List;

@Configuration
@EnableWebSecurity
@RequiredArgsConstructor
public class SecurityConfig {

    private final ApiKeyAuthFilter apiKeyAuthFilter;
    private final JwtAuthFilter jwtAuthFilter;
    private final UserDetailsService userDetailsService;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.cors.allowed-origins:http://localhost:5173,http://localhost:5174,http://localhost:5175,http://localhost:5176,http://localhost:5177}")
    private List<String> allowedOrigins;

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
            .cors(cors -> cors.configurationSource(corsConfigurationSource()))
            .csrf(csrf -> csrf.disable())
            .exceptionHandling(ex -> ex.authenticationEntryPoint((request, response, authException) -> {
                response.sendError(HttpServletResponse.SC_UNAUTHORIZED, "Unauthorized");
            }))
            .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .authorizeHttpRequests(auth -> auth
                .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                .requestMatchers("/api/public/merchants/apply").permitAll()
                .requestMatchers("/api/public/**").permitAll()
                .requestMatchers("/api/auth/login").permitAll()
                .requestMatchers("/api/auth/**").authenticated()
                .requestMatchers("/pay/**", "/api/pay/**").permitAll()
                // The merchant REST API: API keys only (ApiKeyAuthFilter). A portal
                // session is not an API credential, and a key is nothing else.
                .requestMatchers("/api/v1/**").hasAuthority(ApiKeyAuthFilter.API_AUTHORITY)
                .requestMatchers("/error").permitAll()
                .requestMatchers("/api/user/**").authenticated()
                .requestMatchers("/api/admin/**").hasAnyAuthority("ROLE_SUPER_ADMIN", "ROLE_ADMIN")
                .requestMatchers("/api/merchant/**").hasAnyAuthority("ROLE_MERCHANT", "ROLE_SUPER_ADMIN")
                .requestMatchers("/api/agent/**").hasAnyAuthority("ROLE_AGENT", "ROLE_SUPER_ADMIN")
                // Agent SMS-forwarder apps post here from a phone — no JWT; the
                // endpoint enforces its own X-Internal-Secret (and, once wired, a
                // per-agent device token). Everything else under /api/internal/** stays SUPER_ADMIN.
                .requestMatchers(HttpMethod.POST, "/api/internal/sms-gateway/forward").permitAll()
                // Internal endpoints require SUPER_ADMIN — NOT public
                .requestMatchers("/api/internal/**").hasAuthority("ROLE_SUPER_ADMIN")
                // Swagger restricted to admin roles — disable completely in production via env
                .requestMatchers("/swagger-ui/**", "/v3/api-docs/**").hasAnyAuthority("ROLE_SUPER_ADMIN", "ROLE_ADMIN")
                // WebSocket requires authentication (JWT validated by JwtAuthFilter before upgrade)
                .requestMatchers("/ws/**").authenticated()
                .requestMatchers("/actuator/health").permitAll()
                // Metrics and every other actuator endpoint: admin roles only (never a merchant API key)
                .requestMatchers("/actuator/**").hasAnyAuthority("ROLE_SUPER_ADMIN", "ROLE_ADMIN")
                .anyRequest().authenticated()
            )
            .authenticationProvider(localDaoAuthProvider())
            .addFilterBefore(apiKeyAuthFilter, UsernamePasswordAuthenticationFilter.class)
            .addFilterBefore(jwtAuthFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }

    /** Local provider — NOT a @Bean so it doesn't pollute the global AuthenticationManager. */
    private DaoAuthenticationProvider localDaoAuthProvider() {
        DaoAuthenticationProvider provider = new DaoAuthenticationProvider();
        provider.setUserDetailsService(userDetailsService);
        provider.setPasswordEncoder(passwordEncoder);
        return provider;
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration config = new CorsConfiguration();
        config.setAllowedOrigins(allowedOrigins);
        config.setAllowedMethods(List.of("GET", "POST", "PUT", "DELETE", "OPTIONS"));
        config.setAllowedHeaders(List.of("Authorization", "Content-Type", "X-Requested-With"));
        // Statement downloads name their file; the login throttle says when to retry.
        config.setExposedHeaders(List.of("Content-Disposition", "X-Row-Count", "Retry-After"));
        config.setAllowCredentials(true);
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", config);
        return source;
    }
}
