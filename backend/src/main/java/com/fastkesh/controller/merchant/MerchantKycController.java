package com.fastkesh.controller.merchant;

import com.fastkesh.entity.KycApplication;
import com.fastkesh.entity.KycDocType;
import com.fastkesh.entity.KycDocument;
import com.fastkesh.entity.Merchant;
import com.fastkesh.repository.MerchantRepository;
import com.fastkesh.service.KycService;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.*;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * Merchant-portal KYB application — the merchant fills and submits it, then
 * tracks the review outcome here. One application per merchant.
 */
@RestController
@RequestMapping("/api/merchant/kyc")
@RequiredArgsConstructor
public class MerchantKycController {

    private final KycService kyc;
    private final MerchantRepository merchantRepo;

    private Merchant me() {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        return merchantRepo.findByContactEmailIgnoreCase(email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "No merchant profile for " + email));
    }

    private KycApplication mine() {
        return kyc.getOrCreateForMerchant(me().getId());
    }

    @GetMapping
    public Map<String, Object> get() {
        KycApplication a = mine();
        return Map.of("application", a, "documents", kyc.documents(a.getId()));
    }

    @PutMapping
    public KycApplication save(@RequestBody KycApplication patch) {
        return kyc.saveDraft(mine(), patch);
    }

    @PostMapping("/submit")
    public KycApplication submit() {
        return kyc.submit(mine());
    }

    @PostMapping(value = "/documents", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public KycDocument upload(@RequestParam("type") KycDocType type,
                             @RequestParam("file") MultipartFile file) {
        return kyc.addDocument(mine(), type, file);
    }

    @DeleteMapping("/documents/{docId}")
    public Map<String, Object> deleteDoc(@PathVariable UUID docId) {
        kyc.deleteDocument(mine(), docId);
        return Map.of("deleted", true);
    }

    @GetMapping("/documents/{docId}")
    public ResponseEntity<ByteArrayResource> download(@PathVariable UUID docId) {
        KycApplication a = mine();
        List<KycDocument> docs = kyc.documents(a.getId());
        KycDocument d = docs.stream().filter(x -> x.getId().equals(docId)).findFirst()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Document not found"));
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(d.getContentType()))
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + d.getFileName() + "\"")
                .body(new ByteArrayResource(d.getBytes()));
    }
}
