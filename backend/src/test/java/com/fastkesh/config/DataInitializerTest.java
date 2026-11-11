package com.fastkesh.config;

import com.fastkesh.entity.AgentProfile;
import com.fastkesh.entity.Merchant;
import com.fastkesh.entity.SystemUser;
import com.fastkesh.repository.AgentProfileRepository;
import com.fastkesh.repository.MerchantRepository;
import com.fastkesh.repository.SystemUserRepository;
import com.fastkesh.repository.UserSessionRepository;
import com.fastkesh.service.ApiKeyService;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Earlier migrations published the seed accounts' password ("admin123") in the
 * source tree. On boot, any seed account still holding a published hash — or the
 * marker V38 overwrote it with — must get a fresh, secret, temporary password and
 * lose its sessions; an account whose owner set their own password is left alone.
 */
class DataInitializerTest {

    private static final String PUBLISHED_ADMIN123 = "$2a$10$bS/QNmKzAveMoAxWmr5BkOtRecNVfxvPidTCOmZ06456e9g4DheYW";
    private static final String V38_MARKER = "{revoked}published-default-credential";

    private final SystemUserRepository userRepo = mock(SystemUserRepository.class);
    private final MerchantRepository merchantRepo = mock(MerchantRepository.class);
    private final AgentProfileRepository agentRepo = mock(AgentProfileRepository.class);
    private final UserSessionRepository sessionRepo = mock(UserSessionRepository.class);
    private final PasswordEncoder encoder = new BCryptPasswordEncoder(4);

    private final DataInitializer init = new DataInitializer(userRepo, merchantRepo, agentRepo, encoder,
            new ApiKeyService(), sessionRepo);

    private SystemUser account(String email, String hash) {
        SystemUser u = new SystemUser();
        u.setEmail(email);
        u.setFullName(email);
        u.setPasswordHash(hash);
        when(userRepo.findByEmail(email)).thenReturn(Optional.of(u));
        return u;
    }

    @Test
    void seedAccountsOnAPublishedPasswordGetAFreshTemporaryOne() {
        String ownHash = encoder.encode("a password the merchant chose");
        SystemUser admin = account("admin@fastkesh.com", PUBLISHED_ADMIN123);
        SystemUser merchant = account("merchant@fastkesh.com", ownHash);
        SystemUser agent = account("agent@fastkesh.com", V38_MARKER);
        Merchant profile = new Merchant();
        profile.setContactEmail("merchant@fastkesh.com");
        when(merchantRepo.findAll()).thenReturn(List.of(profile));
        when(agentRepo.findByEmail("agent@fastkesh.com")).thenReturn(Optional.of(new AgentProfile()));

        init.run();

        for (SystemUser replaced : List.of(admin, agent)) {
            assertThat(DataInitializer.PUBLISHED_PASSWORD_HASHES).doesNotContain(replaced.getPasswordHash());
            assertThat(replaced.getPasswordHash()).startsWith("$2");
            assertThat(encoder.matches("admin123", replaced.getPasswordHash())).isFalse();
            assertThat(replaced.isMustChangePassword()).isTrue();
        }
        verify(sessionRepo).revokeAllForUser("admin@fastkesh.com");
        verify(sessionRepo).revokeAllForUser("agent@fastkesh.com");

        assertThat(merchant.getPasswordHash()).isEqualTo(ownHash);
        assertThat(merchant.isMustChangePassword()).isFalse();
        verify(sessionRepo, never()).revokeAllForUser("merchant@fastkesh.com");
    }
}
