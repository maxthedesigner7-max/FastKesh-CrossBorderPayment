package com.fastkesh.controller.publicapi;

import com.fastkesh.entity.Merchant;
import com.fastkesh.entity.MerchantStatus;
import com.fastkesh.entity.Notification;
import com.fastkesh.entity.SystemUser;
import com.fastkesh.repository.MerchantRepository;
import com.fastkesh.repository.SystemUserRepository;
import com.fastkesh.service.ComplianceService;
import com.fastkesh.service.NotificationService;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.Base64;
import java.util.List;
import java.util.Map;

/**
 * PublicMerchantController — merchant onboarding from the landing page.
 *
 * A submission in a prohibited category is refused here, before any account is
 * created. Everything else lands as a PENDING merchant with a provisioned portal
 * login (temp password in the response) — the merchant then signs in and
 * completes the full KYB application in-portal, which an admin reviews.
 */
@RestController
@RequestMapping("/api/public/merchants")
@RequiredArgsConstructor
public class PublicMerchantController {

    private static final Logger log = LoggerFactory.getLogger(PublicMerchantController.class);

    private final MerchantRepository merchantRepo;
    private final SystemUserRepository userRepo;
    private final ComplianceService compliance;
    private final NotificationService notificationService;
    private final PasswordEncoder passwordEncoder;

    @GetMapping("/prohibited-categories")
    public List<String> prohibitedCategories() {
        return compliance.prohibitedCategories();
    }

    @PostMapping("/apply")
    public ResponseEntity<?> submitApplication(@RequestBody Map<String, Object> body) {
        String businessName = str(body, "businessName");
        if (businessName == null) {
            String first = str(body, "firstName");
            String last = str(body, "lastName");
            businessName = ((first == null ? "" : first) + " " + (last == null ? "" : last)).trim();
        }
        String email = str(body, "email");
        String category = str(body, "category");

        if (email == null || email.isBlank() || businessName == null || businessName.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("error", "businessName and email are required"));
        }
        if (category == null || category.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of(
                    "error", "category is required",
                    "prohibited", compliance.prohibitedCategories()));
        }
        if (compliance.isProhibited(category)) {
            log.info("[Onboarding] refused prohibited category '{}' for {}", category, email);
            return ResponseEntity.status(422).body(Map.of(
                    "error", "We cannot onboard businesses in this category.",
                    "category", category));
        }
        String normalisedEmail = email.trim().toLowerCase();
        if (merchantRepo.findByContactEmailIgnoreCase(normalisedEmail).isPresent()) {
            return ResponseEntity.badRequest().body(Map.of("error", "An application with this email already exists."));
        }
        if (userRepo.findByEmailIgnoreCase(normalisedEmail).isPresent()) {
            return ResponseEntity.badRequest().body(Map.of("error", "This email is already registered."));
        }

        Merchant m = new Merchant();
        m.setBusinessName(businessName);
        m.setContactEmail(normalisedEmail);
        m.setContactPhone(str(body, "phone"));
        m.setWebsite(str(body, "website"));
        m.setCountryCode(str(body, "countryCode") != null ? str(body, "countryCode") : "BD");
        m.setCategory(category.trim());
        m.setRegistrationNo(str(body, "registrationNo"));
        m.setOwnerName(str(body, "ownerName"));
        m.setUseCase(str(body, "useCase"));
        BigDecimal vol = decimal(body, "expectedMonthlyVolumeUsd");
        if (vol != null) m.setExpectedMonthlyVolumeUsd(vol);
        m.setStatus(MerchantStatus.PENDING);
        m.setKycVerified(false);
        m.setKybStatus("DRAFT");   // real KYB is submitted from the portal

        merchantRepo.save(m);

        // Provision the portal login so the merchant can sign in and finish KYB.
        String tempPassword = randomPassword();
        SystemUser login = new SystemUser();
        login.setEmail(normalisedEmail);
        login.setFullName(businessName);
        login.setRole("MERCHANT");
        login.setPasswordHash(passwordEncoder.encode(tempPassword));
        login.setMustChangePassword(true);
        userRepo.save(login);

        log.info("[Onboarding] application received: {} ({}, {}) — portal login provisioned",
                businessName, category, normalisedEmail);

        notificationService.notifyAdmins("New merchant application",
                m.getBusinessName() + " started an application in category \"" + m.getCategory()
                        + "\" — KYB not yet submitted.",
                Notification.NotificationType.INFO);

        return ResponseEntity.ok(Map.of(
                "message", "Application started. Sign in to the merchant portal to complete verification.",
                "id", m.getId(),
                "kybStatus", m.getKybStatus(),
                "loginEmail", normalisedEmail,
                "tempPassword", tempPassword));
    }

    private static String randomPassword() {
        byte[] b = new byte[18];
        new java.security.SecureRandom().nextBytes(b);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(b);
    }

    private static String str(Map<String, Object> b, String k) {
        Object v = b.get(k);
        return v == null ? null : String.valueOf(v);
    }

    private static BigDecimal decimal(Map<String, Object> b, String k) {
        Object v = b.get(k);
        if (v == null) return null;
        try { return new BigDecimal(String.valueOf(v)); } catch (NumberFormatException e) { return null; }
    }
}
