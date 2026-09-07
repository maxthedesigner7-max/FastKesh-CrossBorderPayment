package com.fastkesh.entity;

/**
 * DRAFT     — created, applicant still filling it in
 * SUBMITTED — applicant sent it for review
 * IN_REVIEW — an admin has opened it
 * MORE_INFO — admin bounced it back for changes; applicant can edit + resubmit
 * APPROVED  — verified; the subject profile is activated
 * REJECTED  — declined; rejectionReason is shown to the applicant
 */
public enum KycStatus {
    DRAFT,
    SUBMITTED,
    IN_REVIEW,
    MORE_INFO,
    APPROVED,
    REJECTED
}
