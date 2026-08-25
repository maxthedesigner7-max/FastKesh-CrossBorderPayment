package com.fastkesh.repository;

import com.fastkesh.entity.PlatformWebhook;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.UUID;

public interface PlatformWebhookRepository extends JpaRepository<PlatformWebhook, UUID> {
}
