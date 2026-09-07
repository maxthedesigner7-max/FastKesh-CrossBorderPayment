package com.fastkesh.repository;

import com.fastkesh.entity.KycDocument;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface KycDocumentRepository extends JpaRepository<KycDocument, UUID> {

    List<KycDocument> findByApplicationIdOrderByUploadedAtAsc(UUID applicationId);

    long countByApplicationId(UUID applicationId);

    void deleteByApplicationId(UUID applicationId);
}
