package com.fastkesh.service;

import com.fastkesh.entity.*;
import com.fastkesh.repository.AgentProfileRepository;
import com.fastkesh.repository.KycApplicationRepository;
import com.fastkesh.repository.KycDocumentRepository;
import com.fastkesh.repository.MerchantRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.util.*;

/**
 * KycService — the agent / merchant verification application.
 *
 * The applicant edits a single row from their portal (DRAFT → SUBMITTED); an
 * admin reviews every application in one queue and calls {@link #decide}. On
 * APPROVED the underlying agent / merchant profile is activated (existing
 * {@link MerchantService#approveKyc} / {@link AgentService#activateAgent}
 * paths); on REJECTED the reason is stored for the applicant to see and fix.
 */
@Service
@Slf4j
@RequiredArgsConstructor
public class KycService {

    public static final long MAX_DOC_BYTES = 8L * 1024 * 1024;         // 8 MB
    private static final Set<String> ALLOWED_CONTENT_TYPES = Set.of(
            "application/pdf", "image/jpeg", "image/jpg", "image/png", "image/webp");

    private final KycApplicationRepository appRepo;
    private final KycDocumentRepository docRepo;
    private final MerchantRepository merchantRepo;
    private final AgentProfileRepository agentRepo;
    private final MerchantService merchantService;
    private final AgentService agentService;
    private final ComplianceService compliance;
    private final AuditService auditService;
    private final NotificationService notifications;

    private static final EnumSet<KycStatus> EDITABLE =
            EnumSet.of(KycStatus.DRAFT, KycStatus.MORE_INFO, KycStatus.REJECTED);

    // ────────────────────────────────────────────────────────────
    //  Applicant side
    // ────────────────────────────────────────────────────────────

    @Transactional
    public KycApplication getOrCreateForMerchant(UUID merchantId) {
        return appRepo.findBySubjectTypeAndSubjectId(KycSubjectType.MERCHANT, merchantId)
                .orElseGet(() -> {
                    Merchant m = merchantService.findById(merchantId);
                    KycApplication a = base(KycSubjectType.MERCHANT, merchantId);
                    a.setLegalName(m.getBusinessName());
                    a.setBusinessName(m.getBusinessName());
                    a.setContactEmail(m.getContactEmail());
                    a.setContactPhone(m.getContactPhone());
                    a.setCountryCode(m.getCountryCode());
                    a.setBusinessCategory(m.getCategory());
                    a.setWebsite(m.getWebsite());
                    a.setOwnerName(m.getOwnerName());
                    a.setRegistrationNo(m.getRegistrationNo());
                    a.setExpectedMonthlyVolumeUsd(m.getExpectedMonthlyVolumeUsd());
                    a.setUseCase(m.getUseCase());
                    if (m.isKycVerified()) { a.setStatus(KycStatus.APPROVED); }
                    return appRepo.save(a);
                });
    }

    @Transactional
    public KycApplication getOrCreateForAgent(UUID agentId) {
        return appRepo.findBySubjectTypeAndSubjectId(KycSubjectType.AGENT, agentId)
                .orElseGet(() -> {
                    AgentProfile ag = agentService.findById(agentId);
                    KycApplication a = base(KycSubjectType.AGENT, agentId);
                    a.setLegalName(ag.getFullName());
                    a.setContactEmail(ag.getEmail());
                    a.setContactPhone(ag.getPhone());
                    a.setCountryCode(ag.getCountryCode());
                    if (ag.getStatus() == AgentStatus.ACTIVE)   { a.setStatus(KycStatus.APPROVED); }
                    if (ag.getStatus() == AgentStatus.REJECTED)  { a.setStatus(KycStatus.REJECTED); }
                    return appRepo.save(a);
                });
    }

    private KycApplication base(KycSubjectType type, UUID subjectId) {
        KycApplication a = new KycApplication();
        a.setSubjectType(type);
        a.setSubjectId(subjectId);
        a.setStatus(KycStatus.DRAFT);
        return a;
    }

    /** Copy the applicant-editable fields from {@code patch} onto the row. */
    @Transactional
    public KycApplication saveDraft(KycApplication app, KycApplication patch) {
        requireEditable(app);
        app.setLegalName(trim(patch.getLegalName()));
        app.setContactEmail(trim(patch.getContactEmail()));
        app.setContactPhone(trim(patch.getContactPhone()));
        app.setCountryCode(trim(patch.getCountryCode()));
        app.setAddressLine(trim(patch.getAddressLine()));
        app.setCity(trim(patch.getCity()));
        app.setPostalCode(trim(patch.getPostalCode()));
        app.setDateOfBirth(patch.getDateOfBirth());
        app.setNationalIdNumber(trim(patch.getNationalIdNumber()));
        app.setBusinessName(trim(patch.getBusinessName()));
        app.setRegistrationNo(trim(patch.getRegistrationNo()));
        app.setBusinessCategory(trim(patch.getBusinessCategory()));
        app.setWebsite(trim(patch.getWebsite()));
        app.setOwnerName(trim(patch.getOwnerName()));
        app.setExpectedMonthlyVolumeUsd(patch.getExpectedMonthlyVolumeUsd());
        app.setUseCase(trim(patch.getUseCase()));
        app.setBankAccountName(trim(patch.getBankAccountName()));
        app.setBankAccountNumber(trim(patch.getBankAccountNumber()));
        app.setBankName(trim(patch.getBankName()));
        return appRepo.save(app);
    }

    @Transactional
    public KycDocument addDocument(KycApplication app, KycDocType type, MultipartFile file) {
        requireEditable(app);
        if (file == null || file.isEmpty()) {
            throw bad("The file is empty.");
        }
        if (file.getSize() > MAX_DOC_BYTES) {
            throw bad("File is larger than 8 MB.");
        }
        String ct = file.getContentType() == null ? "" : file.getContentType().toLowerCase();
        if (!ALLOWED_CONTENT_TYPES.contains(ct)) {
            throw bad("Only PDF, JPG, PNG or WebP files are accepted.");
        }
        KycDocument d = new KycDocument();
        d.setApplicationId(app.getId());
        d.setDocType(type);
        d.setFileName(sanitiseName(file.getOriginalFilename()));
        d.setContentType(ct);
        d.setSizeBytes(file.getSize());
        try {
            d.setBytes(file.getBytes());
        } catch (Exception e) {
            throw bad("Could not read the uploaded file.");
        }
        return docRepo.save(d);
    }

    @Transactional
    public void deleteDocument(KycApplication app, UUID docId) {
        requireEditable(app);
        KycDocument d = docRepo.findById(docId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Document not found"));
        if (!d.getApplicationId().equals(app.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Document does not belong to this application");
        }
        docRepo.delete(d);
    }

    @Transactional
    public KycApplication submit(KycApplication app) {
        requireEditable(app);

        List<String> missing = new ArrayList<>();
        req(missing, "legal name", app.getLegalName());
        req(missing, "contact email", app.getContactEmail());
        req(missing, "contact phone", app.getContactPhone());
        req(missing, "country", app.getCountryCode());
        req(missing, "address", app.getAddressLine());
        req(missing, "city", app.getCity());
        req(missing, "bank account name", app.getBankAccountName());
        req(missing, "bank account number", app.getBankAccountNumber());
        req(missing, "bank name", app.getBankName());

        List<KycDocument> docs = docRepo.findByApplicationIdOrderByUploadedAtAsc(app.getId());
        Set<KycDocType> haveTypes = new HashSet<>();
        docs.forEach(d -> haveTypes.add(d.getDocType()));

        if (app.getSubjectType() == KycSubjectType.AGENT) {
            req(missing, "date of birth", app.getDateOfBirth());
            req(missing, "national ID number", app.getNationalIdNumber());
            if (!haveTypes.contains(KycDocType.NATIONAL_ID)) { missing.add("a national ID document"); }
        } else {
            req(missing, "business name", app.getBusinessName());
            req(missing, "registration number", app.getRegistrationNo());
            req(missing, "business category", app.getBusinessCategory());
            if (compliance.isProhibited(app.getBusinessCategory())) {
                throw new ResponseStatusException(HttpStatus.UNPROCESSABLE_ENTITY,
                        "We cannot onboard businesses in this category.");
            }
            if (!haveTypes.contains(KycDocType.BUSINESS_REGISTRATION)) { missing.add("a business registration document"); }
            if (!haveTypes.contains(KycDocType.NATIONAL_ID)) { missing.add("an ID document for the owner"); }
        }
        if (!haveTypes.contains(KycDocType.PROOF_OF_ADDRESS)) { missing.add("a proof of address"); }

        if (!missing.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.UNPROCESSABLE_ENTITY,
                    "Still needed: " + String.join(", ", missing));
        }

        app.setStatus(KycStatus.SUBMITTED);
        app.setSubmittedAt(java.time.LocalDateTime.now());
        app.setRejectionReason(null);
        KycApplication saved = appRepo.save(app);

        notifications.notifyAdmins("KYC application submitted",
                label(saved) + " submitted a " + saved.getSubjectType().name().toLowerCase()
                        + " verification application — review needed.",
                Notification.NotificationType.INFO);

        auditService.log("KYC_SUBMIT", saved.getSubjectType().name(), saved.getSubjectId().toString(),
                "KYC application " + saved.getId() + " submitted");
        return saved;
    }

    // ────────────────────────────────────────────────────────────
    //  Admin side
    // ────────────────────────────────────────────────────────────

    /** A status is a review queue (latest submission first); no status is everything, latest change first. */
    public org.springframework.data.domain.Page<KycApplication> list(KycStatus status, Integer page, Integer size) {
        org.springframework.data.domain.Sort sort = status == null
                ? org.springframework.data.domain.Sort.by(org.springframework.data.domain.Sort.Direction.DESC, "updatedAt")
                : org.springframework.data.domain.Sort.by(org.springframework.data.domain.Sort.Direction.DESC, "submittedAt");
        return appRepo.findAll(com.fastkesh.util.Specs.<KycApplication>eq("status", status),
                com.fastkesh.util.Paging.of(page, size, sort));
    }

    public KycApplication get(UUID id) {
        return appRepo.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Application not found"));
    }

    public List<KycDocument> documents(UUID applicationId) {
        return docRepo.findByApplicationIdOrderByUploadedAtAsc(applicationId);
    }

    public KycDocument document(UUID docId) {
        return docRepo.findById(docId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Document not found"));
    }

    public Map<String, Long> counts() {
        Map<String, Long> m = new LinkedHashMap<>();
        for (KycStatus s : KycStatus.values()) { m.put(s.name(), appRepo.countByStatus(s)); }
        return m;
    }

    @Transactional
    public KycApplication decide(UUID id, KycStatus decision, String reviewNotes,
                                 String rejectionReason, String adminName) {
        KycApplication app = get(id);
        if (decision != KycStatus.APPROVED && decision != KycStatus.REJECTED
                && decision != KycStatus.MORE_INFO && decision != KycStatus.IN_REVIEW) {
            throw bad("decision must be APPROVED, REJECTED, MORE_INFO or IN_REVIEW");
        }
        app.setReviewNotes(trim(reviewNotes));
        app.setReviewedBy(adminName);
        app.setReviewedAt(java.time.LocalDateTime.now());

        switch (decision) {
            case APPROVED -> approve(app);
            case REJECTED -> {
                if (trim(rejectionReason) == null) { throw bad("A rejection reason is required."); }
                app.setRejectionReason(rejectionReason.trim());
                app.setStatus(KycStatus.REJECTED);
                if (app.getSubjectType() == KycSubjectType.AGENT) {
                    agentRepo.findById(app.getSubjectId()).ifPresent(a -> {
                        a.setStatus(AgentStatus.REJECTED);
                        agentRepo.save(a);
                    });
                } else {
                    merchantRepo.findById(app.getSubjectId()).ifPresent(mm -> {
                        mm.setKybStatus("REJECTED");
                        mm.setKybNotes(rejectionReason.trim());
                        merchantRepo.save(mm);
                    });
                }
                notifyApplicant(app, "KYC application declined",
                        "Your verification application was not approved: " + rejectionReason.trim());
            }
            case MORE_INFO -> {
                app.setRejectionReason(trim(rejectionReason));   // reused as the "what to fix" note
                app.setStatus(KycStatus.MORE_INFO);
                notifyApplicant(app, "KYC application needs changes",
                        trim(rejectionReason) == null ? "Please review and resubmit your application."
                                : "Please update your application: " + rejectionReason.trim());
            }
            case IN_REVIEW -> app.setStatus(KycStatus.IN_REVIEW);
            default -> { }
        }

        KycApplication saved = appRepo.save(app);
        auditService.log("KYC_" + decision.name(), app.getSubjectType().name(), app.getSubjectId().toString(),
                "KYC application " + app.getId() + " → " + decision.name()
                        + (adminName == null ? "" : " by " + adminName));
        return saved;
    }

    private void approve(KycApplication app) {
        app.setStatus(KycStatus.APPROVED);
        app.setRejectionReason(null);
        if (app.getSubjectType() == KycSubjectType.MERCHANT) {
            merchantRepo.findById(app.getSubjectId()).ifPresent(m -> {
                if (trim(app.getBusinessName()) != null)   { m.setBusinessName(app.getBusinessName()); }
                if (trim(app.getContactPhone()) != null)    { m.setContactPhone(app.getContactPhone()); }
                if (trim(app.getBusinessCategory()) != null){ m.setCategory(app.getBusinessCategory()); }
                if (trim(app.getWebsite()) != null)         { m.setWebsite(app.getWebsite()); }
                if (trim(app.getOwnerName()) != null)       { m.setOwnerName(app.getOwnerName()); }
                if (trim(app.getRegistrationNo()) != null)  { m.setRegistrationNo(app.getRegistrationNo()); }
                if (app.getExpectedMonthlyVolumeUsd() != null) { m.setExpectedMonthlyVolumeUsd(app.getExpectedMonthlyVolumeUsd()); }
                if (trim(app.getUseCase()) != null)         { m.setUseCase(app.getUseCase()); }
                merchantRepo.save(m);
            });
            merchantService.approveKyc(app.getSubjectId());   // kycVerified, kybStatus=VERIFIED, ACTIVE, keys, audit
        } else {
            agentRepo.findById(app.getSubjectId()).ifPresent(a -> {
                if (trim(app.getContactPhone()) != null) { a.setPhone(app.getContactPhone()); }
                if (trim(app.getCountryCode()) != null)  { a.setCountryCode(app.getCountryCode()); }
                a.setPayoutConfig(bankJson(app));
                agentRepo.save(a);
            });
            agentService.activateAgent(app.getSubjectId());
        }
        notifyApplicant(app, "KYC approved", "Your verification is approved — your account is now active.");
    }

    // ────────────────────────────────────────────────────────────
    //  helpers
    // ────────────────────────────────────────────────────────────

    private void requireEditable(KycApplication app) {
        if (!EDITABLE.contains(app.getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "This application is " + app.getStatus() + " and can no longer be edited.");
        }
    }

    private void notifyApplicant(KycApplication app, String title, String body) {
        if (trim(app.getContactEmail()) != null) {
            notifications.safeSend(app.getContactEmail(), title, body, Notification.NotificationType.INFO);
        }
    }

    private static String label(KycApplication a) {
        String n = a.getBusinessName() != null ? a.getBusinessName() : a.getLegalName();
        return n != null ? n : a.getContactEmail();
    }

    private static String bankJson(KycApplication a) {
        return "{\"bank\":{\"name\":" + jstr(a.getBankName())
                + ",\"accountName\":" + jstr(a.getBankAccountName())
                + ",\"accountNumber\":" + jstr(a.getBankAccountNumber()) + "}}";
    }

    private static String jstr(String s) {
        if (s == null) { return "null"; }
        return "\"" + s.replace("\\", "\\\\").replace("\"", "\\\"") + "\"";
    }

    private static void req(List<String> missing, String label, Object v) {
        if (v == null || (v instanceof String s && s.isBlank())) { missing.add(label); }
    }

    private static String trim(String s) {
        if (s == null) { return null; }
        String t = s.trim();
        return t.isEmpty() ? null : t;
    }

    private static String sanitiseName(String name) {
        if (name == null || name.isBlank()) { return "document"; }
        String n = name.replaceAll("[\\\\/:*?\"<>|]", "_").trim();
        return n.length() > 200 ? n.substring(n.length() - 200) : n;
    }

    private static ResponseStatusException bad(String msg) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, msg);
    }
}
