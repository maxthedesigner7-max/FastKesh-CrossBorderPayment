package com.fastkesh.config;

import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.userdetails.User;

import java.util.Collection;

/**
 * Spring's {@link User} plus the account flags the request filter checks on every
 * call (see {@link JwtAuthFilter}): whether the account is still active, and
 * whether it is still on a temporary password.
 *
 * <p>{@code active} is deliberately not Spring's {@code enabled}: that flag is
 * checked at sign-in before the password, which would tell a password-guesser
 * that an account exists but is disabled. Sign-in keeps its own check, after the
 * password.
 */
public class FkUserDetails extends User {

    private final boolean mustChangePassword;
    private final boolean active;

    public FkUserDetails(String username, String password, Collection<? extends GrantedAuthority> authorities,
                         boolean mustChangePassword, boolean active) {
        super(username, password, authorities);
        this.mustChangePassword = mustChangePassword;
        this.active = active;
    }

    public boolean isMustChangePassword() {
        return mustChangePassword;
    }

    public boolean isActive() {
        return active;
    }
}
