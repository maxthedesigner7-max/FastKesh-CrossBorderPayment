package com.fastkesh.controller.publicapi;

import com.fastkesh.entity.Merchant;
import com.fastkesh.entity.MerchantStatus;
import com.fastkesh.repository.MerchantRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

/**
 * PublicMerchantController
 * 
 * Handles incoming applications from the FastKesh landing page.
 */
@RestController
@RequestMapping("/api/public/merchants")
public class PublicMerchantController {

    private final MerchantRepository merchantRepo;

    public PublicMerchantController(MerchantRepository merchantRepo) {
        this.merchantRepo = merchantRepo;
    }

    @PostMapping("/apply")
    public ResponseEntity<?> submitApplication(@RequestBody Map<String, String> body) {
        String businessName = body.get("firstName") + " " + body.get("lastName");
        String email = body.get("email");
        String website = body.get("website");

        // Basic check for existing application
        if (merchantRepo.findByContactEmail(email).isPresent()) {
            return ResponseEntity.badRequest().body(Map.of("error", "An application with this email already exists."));
        }

        Merchant profile = new Merchant();
        profile.setBusinessName(businessName);
        profile.setContactEmail(email);
        profile.setWebsite(website);
        profile.setStatus(MerchantStatus.PENDING);
        profile.setKycVerified(false);

        merchantRepo.save(profile);

        return ResponseEntity.ok(Map.of("message", "Application submitted successfully", "id", profile.getId()));
    }
}
