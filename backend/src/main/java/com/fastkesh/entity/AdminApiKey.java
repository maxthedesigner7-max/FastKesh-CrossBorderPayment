package com.fastkesh.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "admin_api_keys")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class AdminApiKey {

    @Id
    @GeneratedValue(strategy = GenerationType.AUTO)
    private UUID id;

    @Column(nullable = false)
    private String keyHash;

    @Column(nullable = false)
    private String label;
    
    /** Plaintext — only in the create response; never persisted (see V36). */
    @Transient
    private String apiKey;
    
    private String apiKeyPrefix;

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    private LocalDateTime lastUsed;

    @Column(nullable = false)
    private String status = "ACTIVE"; // ACTIVE, REVOKED

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
    }
}

