package com.fastkesh.it;

import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.web.SecurityFilterChain;

/**
 * Lets the pipeline's own webhook deliveries reach {@link WebhookSink} — the app
 * secures every path with {@code anyRequest().authenticated()}, and the webhook
 * {@code RestTemplate} sends no credentials. This chain is scoped to
 * {@code /__it__/**} and ordered ahead of the app's, so nothing else changes.
 */
@TestConfiguration
public class ItSecurityConfig {

    @Bean
    @Order(Ordered.HIGHEST_PRECEDENCE)
    SecurityFilterChain itSinkChain(HttpSecurity http) throws Exception {
        http.securityMatcher("/__it__/**")
                .csrf(AbstractHttpConfigurer::disable)
                .authorizeHttpRequests(auth -> auth.anyRequest().permitAll());
        return http.build();
    }
}
