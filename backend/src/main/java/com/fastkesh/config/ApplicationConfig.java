package com.fastkesh.config;

import com.fastkesh.repository.SystemUserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.client.RestTemplate;

import java.util.List;

@Configuration
@RequiredArgsConstructor
@Slf4j
public class ApplicationConfig {

    private final SystemUserRepository adminRepo;

    @Bean
    public UserDetailsService userDetailsService() {
        return username -> adminRepo.findByEmail(username)
                .map(user -> {
                    String role = user.getRole();
                    if (!role.startsWith("ROLE_")) role = "ROLE_" + role;
                    return new User(user.getEmail(), user.getPasswordHash(),
                            List.of(new SimpleGrantedAuthority(role)));
                })
                .orElseThrow(() -> new UsernameNotFoundException("Admin not found: " + username));
    }

    // NOTE: AuthenticationProvider is NOT exposed as a global @Bean here.
    // It is created locally inside SecurityConfig and registered via
    // http.authenticationProvider(...) to avoid the Spring Boot warning:
    // "Global AuthenticationManager configured with an AuthenticationProvider bean."

    @Bean
    public AuthenticationManager authenticationManager(AuthenticationConfiguration config) throws Exception {
        return config.getAuthenticationManager();
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        log.info("[Security] Initializing BCryptPasswordEncoder");
        return new BCryptPasswordEncoder();
    }

    /** Shared RestTemplate for outbound calls (webhook delivery, etc.). */
    @Bean
    public RestTemplate restTemplate() {
        return new RestTemplate();
    }
}
