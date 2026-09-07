package com.fastkesh.controller.publicapi;

import com.fastkesh.dto.BulkPayoutRequest;
import com.fastkesh.entity.*;
import com.fastkesh.repository.AgentProfileRepository;
import com.fastkesh.repository.MerchantRepository;
import com.fastkesh.repository.MerchantWithdrawalRepository;
import com.fastkesh.service.AuditService;
import com.fastkesh.service.LedgerService;
import com.fastkesh.service.MerchantService;
import com.fastkesh.service.NotificationService;
import jakarta.servlet.http.HttpServletRequest;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * PayoutController — merchant-facing API for fiat customer cash-out (merchant →
 * FastKesh agent → BDT to the end-customer's mobile wallet).
 *
 * <p><b>DEPRECATED.</b> FastKesh settles merchants in crypto only (USDT TRC20 via
 * {@code /api/v1/settlements}); fiat disbursement to a merchant's own customers is
 * out of scope. These endpoints are <b>disabled by default</b> and return
 * {@code 410 Gone}. Set {@code app.payouts.fiat-enabled=true} only if an operator
 * deliberately reinstates the fiat-payout product. Scheduled for removal.
 *
 * <p>Auth: API key ({@code Authorization: Bearer sk_live_...}), merchantId set by
 * {@code ApiKeyAuthFilter}.
 */
@Deprecated
@RestController
@RequestMapping("/api/v1/payouts")
public class PayoutController {

    private static final Logger log = LoggerFactory.getLogger(PayoutController.class);

    @Value("${app.payouts.fiat-enabled:false}")
    private boolean fiatPayoutsEnabled;

    /** @return a 410 response when the deprecated fiat-payout API is disabled (the default), else null. */
    private ResponseEntity<?> gone() {
        if (fiatPayoutsEnabled) return null;
        return ResponseEntity.status(HttpStatus.GONE).body(Map.of(
                "error", "The fiat customer-payout API is deprecated and disabled.",
                "successor", "/api/v1/settlements",
                "detail", "FastKesh settles merchants in crypto (USDT TRC20) only."));
    }

    private final MerchantService merchantService;
    private final MerchantRepository merchantRepo;
    private final MerchantWithdrawalRepository withdrawalRepo;
    private final AgentProfileRepository agentRepo;
    private final LedgerService ledgerService;
    private final NotificationService notificationService;
    private final AuditService auditService;

    public PayoutController(MerchantService merchantService,
                            MerchantRepository merchantRepo,
                            MerchantWithdrawalRepository withdrawalRepo,
                            AgentProfileRepository agentRepo,
                            LedgerService ledgerService,
                            NotificationService notificationService,
                            AuditService auditService) {
        this.merchantService = merchantService;
        this.merchantRepo = merchantRepo;
        this.withdrawalRepo = withdrawalRepo;
        this.agentRepo = agentRepo;
        this.ledgerService = ledgerService;
        this.notificationService = notificationService;
        this.auditService = auditService;
    }

    /**
     * POST /api/v1/payouts/initiate
     *
     * Single-customer cash-out: merchant triggers a payout to one customer.
     * FastKesh finds an available agent with sufficient BDT float, creates a
     * PENDING withdrawal, and notifies the agent to send BDT to the customer.
     *
     * The actual ledger debit (reverse atomic swap) happens when admin approves
     * the withdrawal via Admin Finance Merchant Withdrawals.
     *
     * Request body:
     * {
     *   "externalId":    "ORDER-12345",        // merchant's reference (idempotency key)
     *   "customerName":  "Rahim Uddin",
     *   "customerPhone": "+8801712345678",      // customer's bKash/Nagad number
     *   "bdtAmount":     5000.00,              // amount in BDT the customer should receive
     *   "currency":      "BDT",
     *   "note":          "Winnings payout"     // optional
     * }
     */
    @PostMapping("/initiate")
    public ResponseEntity<?> initiatePayout(@RequestBody Map<String, Object> body,
                                             HttpServletRequest httpRequest) {
        ResponseEntity<?> deprecated = gone();
        if (deprecated != null) return deprecated;

        // ── Extract & validate merchant identity ─────────────────────────────
        String merchantIdStr = (String) httpRequest.getAttribute("merchantId");
        if (merchantIdStr == null) {
            return ResponseEntity.status(401).body(Map.of("error", "Invalid or missing API key"));
        }
        UUID merchantId = UUID.fromString(merchantIdStr);

        Merchant merchant = merchantRepo.findById(merchantId).orElse(null);
        if (merchant == null) {
            return ResponseEntity.status(401).body(Map.of("error", "Merchant not found"));
        }

        // ── Parse request body ───────────────────────────────────────────────
        String externalId    = getString(body, "externalId");
        String customerName  = getString(body, "customerName");
        String customerPhone = getString(body, "customerPhone");
        String currency      = getString(body, "currency", "BDT");
        String note          = getString(body, "note", "");

        BigDecimal bdtAmount;
        try {
            bdtAmount = new BigDecimal(body.getOrDefault("bdtAmount", "0").toString());
        } catch (NumberFormatException e) {
            return ResponseEntity.badRequest().body(Map.of("error", "Invalid bdtAmount"));
        }

        if (externalId == null || externalId.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("error", "externalId is required (used as idempotency key)"));
        }
        if (customerName == null || customerName.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("error", "customerName is required"));
        }
        if (customerPhone == null || customerPhone.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("error", "customerPhone is required"));
        }
        if (bdtAmount.compareTo(BigDecimal.ONE) < 0) {
            return ResponseEntity.badRequest().body(Map.of("error", "bdtAmount must be at least 1"));
        }

        // ── Idempotency check ────────────────────────────────────────────────
        if (withdrawalRepo.existsByExternalId(externalId)) {
            MerchantWithdrawal existing = withdrawalRepo.findByMerchantId(merchantId).stream()
                    .filter(w -> externalId.equals(w.getExternalId()))
                    .findFirst().orElse(null);
            if (existing != null) {
                return ResponseEntity.ok(Map.of(
                    "status", "already_exists",
                    "payoutId", existing.getId(),
                    "payoutStatus", existing.getStatus().name(),
                    "message", "Payout with this externalId already exists"
                ));
            }
        }

        // ── Find an agent with sufficient BDT float ─────────────────────────
        AgentProfile assignedAgent = agentRepo.findAll().stream()
                .filter(a -> a.getStatus() == AgentStatus.ACTIVE)
                .filter(a -> currency.equalsIgnoreCase(a.getSupportedCurrency()))
                .filter(a -> ledgerService.getCurrentBalance(a.getId().toString(), currency).compareTo(bdtAmount) >= 0)
                .max(java.util.Comparator.comparing(a -> ledgerService.getCurrentBalance(a.getId().toString(), currency)))
                .orElse(null);

        if (assignedAgent == null) {
            log.warn("[Payout] No agent with sufficient {} float ({}) for merchant: {}",
                    currency, bdtAmount, merchant.getBusinessName());
            return ResponseEntity.status(503).body(Map.of(
                "error", "No available agent with sufficient " + currency + " float (" + bdtAmount + " " + currency + "). Try again shortly.",
                "hint", "FastKesh agents may be at capacity. Retry in a few minutes."
            ));
        }

        // ── Create PENDING withdrawal record ─────────────────────────────────
        MerchantWithdrawal w = new MerchantWithdrawal();
        w.setExternalId(externalId);
        w.setMerchantId(merchantId);
        w.setMerchantName(merchant.getBusinessName());
        w.setAmount(bdtAmount);
        w.setCurrency(currency);
        w.setBankName("Mobile Money");          // delivery channel
        w.setAccountNumber(customerPhone);      // destination mobile number
        w.setAccountName(customerName);
        w.setAssignedAgentId(assignedAgent.getId());
        w.setStatus(WithdrawalStatus.PENDING);
        if (!note.isBlank()) w.setNotes(note);

        MerchantWithdrawal saved = withdrawalRepo.save(w);

        // ── Notify the assigned agent ─────────────────────────────────────────
        notificationService.send(
            assignedAgent.getEmail(),
            "New Cash-Out Task",
            "Please send " + bdtAmount + " " + currency + " to " + customerName + " at " + customerPhone
                + " (Payout ID: " + saved.getId() + ")",
            Notification.NotificationType.WARNING
        );

        auditService.log("INITIATE_PAYOUT", "MERCHANT_WITHDRAWAL", saved.getId().toString(),
            "Merchant " + merchant.getBusinessName() + " initiated payout of " + bdtAmount + " " + currency
                + " to " + customerName + " (" + customerPhone + ") via agent " + assignedAgent.getFullName());

        log.info("[Payout] Initiated payout {} for merchant {} agent {} customer {} ({})",
                saved.getId(), merchant.getBusinessName(), assignedAgent.getFullName(), customerName, customerPhone);

        return ResponseEntity.status(201).body(Map.of(
            "status", "initiated",
            "payoutId", saved.getId(),
            "externalId", externalId,
            "bdtAmount", bdtAmount,
            "currency", currency,
            "customerName", customerName,
            "customerPhone", customerPhone,
            "assignedAgent", Map.of(
                "id", assignedAgent.getId(),
                "name", assignedAgent.getFullName(),
                "phone", assignedAgent.getPhone() != null ? assignedAgent.getPhone() : "",
                "country", assignedAgent.getCountryCode()
            ),
            "message", "Payout initiated. Agent will deliver " + currency + " to the customer's mobile wallet. Approve in Admin portal to complete the swap."
        ));
    }

    /**
     * GET /api/v1/payouts/{payoutId}/status
     * Merchant polls this to check if the payout was completed.
     */
    @GetMapping("/{payoutId}/status")
    public ResponseEntity<?> getPayoutStatus(@PathVariable UUID payoutId, HttpServletRequest httpRequest) {
        ResponseEntity<?> deprecated = gone();
        if (deprecated != null) return deprecated;

        String merchantIdStr = (String) httpRequest.getAttribute("merchantId");
        if (merchantIdStr == null) return ResponseEntity.status(401).build();

        UUID merchantId = UUID.fromString(merchantIdStr);
        MerchantWithdrawal w = withdrawalRepo.findById(payoutId).orElse(null);
        if (w == null || !merchantId.equals(w.getMerchantId())) {
            return ResponseEntity.status(404).body(Map.of("error", "Payout not found"));
        }

        return ResponseEntity.ok(Map.of(
            "payoutId",     w.getId(),
            "externalId",   w.getExternalId() != null ? w.getExternalId() : "",
            "status",       w.getStatus().name(),
            "bdtAmount",    w.getAmount(),
            "currency",     w.getCurrency(),
            "customerName", w.getAccountName(),
            "createdAt",    w.getCreatedAt() != null ? w.getCreatedAt().toString() : "",
            "processedAt",  w.getProcessedAt() != null ? w.getProcessedAt().toString() : ""
        ));
    }

    /**
     * POST /api/v1/payouts/bulk
     * Batch payout — initiates multiple customer cash-outs in one API call.
     */
    @PostMapping("/bulk")
    public ResponseEntity<?> createBulkPayout(@RequestBody BulkPayoutRequest req,
                                               HttpServletRequest httpRequest) {
        // @Valid removed: the endpoint is deprecated/disabled, so the 410 must fire
        // regardless of body shape. Re-enabling it is an operator decision — validate then.
        ResponseEntity<?> deprecated = gone();
        if (deprecated != null) return deprecated;

        UUID merchantId = UUID.fromString((String) httpRequest.getAttribute("merchantId"));

        List<MerchantWithdrawal> withdrawals = merchantService.processBulkWithdrawals(merchantId, req);

        return ResponseEntity.ok(Map.of(
            "status", "success",
            "count", withdrawals.size(),
            "withdrawals", withdrawals
        ));
    }

    // ── Helpers ──────────────────────────────────────────────────────────────

    private String getString(Map<String, Object> body, String key) {
        Object val = body.get(key);
        return val != null ? val.toString().trim() : null;
    }

    private String getString(Map<String, Object> body, String key, String defaultValue) {
        Object val = body.get(key);
        return val != null ? val.toString().trim() : defaultValue;
    }
}
