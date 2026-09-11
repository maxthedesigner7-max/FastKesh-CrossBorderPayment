package com.fastkesh.config;

import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.userdetails.User;

import java.util.Collection;

/**
 * Spring's {@link User} plus the one account flag the request filter needs:
 * whether the user is still on a temporary password (see {@link JwtAuthFilter}).
 */
public class FkUserDetails extends User {

    private final boolean mustChangePassword;

    public FkUserDetails(String username, String password, Collection<? extends GrantedAuthority> authorities,
                         boolean mustChangePassword) {
        super(username, password, authorities);
        this.mustChangePassword = mustChangePassword;
    }

    public boolean isMustChangePassword() {
        return mustChangePassword;
    }
}
