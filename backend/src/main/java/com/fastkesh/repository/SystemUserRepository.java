package com.fastkesh.repository;

import com.fastkesh.entity.SystemUser;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;
import java.util.UUID;

public interface SystemUserRepository extends JpaRepository<SystemUser, UUID> {
    Optional<SystemUser> findByEmail(String email);
    Optional<SystemUser> findByEmailIgnoreCase(String email);
}
