package com.fastkesh.repository;

import com.fastkesh.entity.KycApplication;
import com.fastkesh.entity.KycStatus;
import com.fastkesh.entity.KycSubjectType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface KycApplicationRepository extends JpaRepository<KycApplication, UUID> {

    Optional<KycApplication> findBySubjectTypeAndSubjectId(KycSubjectType subjectType, UUID subjectId);

    List<KycApplication> findByStatusOrderBySubmittedAtDesc(KycStatus status);

    List<KycApplication> findAllByOrderByUpdatedAtDesc();

    long countByStatus(KycStatus status);
}
