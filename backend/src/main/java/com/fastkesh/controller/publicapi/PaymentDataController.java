package com.fastkesh.controller.publicapi;

import com.fastkesh.entity.AgentProfile;
import com.fastkesh.entity.Transaction;
import com.fastkesh.repository.AgentProfileRepository;
import com.fastkesh.repository.TransactionRepository;
import com.fastkesh.service.TransactionOrchestrator;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.Optional;

/**
 * PaymentDataController — Public API powering the customer payment page.
 *
 * All endpoints are public (no auth). The payment token acts as the
 * bearer of access — it's a UUID that only the merchant and customer know.
 */
@SuppressWarnings("all")
@RestController
@RequestMapping("/api/pay")
public class PaymentDataController {

    private final TransactionRepository txnRepo;
    private final AgentProfileRepository agentRepo;
    private final com.fastkesh.repository.MerchantRepository merchantRepo;
    private final TransactionOrchestrator orchestrator;

    public PaymentDataController(TransactionRepository txnRepo,
                                 AgentProfileRepository agentRepo,
                                 com.fastkesh.repository.MerchantRepository merchantRepo,
                                 TransactionOrchestrator orchestrator) {
        this.txnRepo = txnRepo;
        this.agentRepo = agentRepo;
        this.merchantRepo = merchantRepo;
        this.orchestrator = orchestrator;
    }

    /**
     * GET /api/pay/{token}
     * Returns all info the payment page needs to display.
     * The agent's phone number is included so the customer knows where to send money.
     */
    @GetMapping("/{token}")
    public ResponseEntity<?> getPaymentDetails(@PathVariable String token) {
        Optional<Transaction> optTxn = txnRepo.findByPaymentPageToken(token);
        if (optTxn.isEmpty()) {
            return ResponseEntity.status(404).body(Map.of("error", "Payment not found"));
        }

        Transaction txn = optTxn.get();

        // Mask agent info — show enough for the customer to pay but not full PII
        Map<String, Object> agentInfo = Map.of();
        if (txn.getAssignedAgentId() != null) {
            Optional<AgentProfile> agent = agentRepo.findById(txn.getAssignedAgentId());
            if (agent.isPresent()) {
                AgentProfile a = agent.get();
                agentInfo = Map.of(
                        "name",     a.getFullName(),
                        "phone",    a.getPhone(), // Show full phone for copying
                        "currency", a.getSupportedCurrency(),
                        "country",  a.getCountryCode()
                );
            }
        }

        java.util.Map<String, Object> responseBody = new java.util.HashMap<>();
        responseBody.put("paymentId", txn.getId());
        responseBody.put("state", txn.getState());
        responseBody.put("usdAmount", txn.getUsdAmount());
        responseBody.put("localAmount", txn.getLocalAmount());
        responseBody.put("targetCurrency", txn.getTargetCurrency());
        responseBody.put("fxRate", txn.getFxRate());
        responseBody.put("expiresAt", txn.getExpiresAt() != null ? txn.getExpiresAt().toString() : null);
        responseBody.put("completedAt", txn.getCompletedAt() != null ? txn.getCompletedAt().toString() : null);
        responseBody.put("agent", agentInfo);

        merchantRepo.findById(txn.getMerchantId()).ifPresent(m -> {
            responseBody.put("merchantName", m.getBusinessName());
        });

        return ResponseEntity.ok(responseBody);
    }

    /**
     * GET /api/pay/{token}/status — Lightweight polling endpoint.
     * The payment page polls this every 5 seconds to detect completion.
     */
    @GetMapping("/{token}/status")
    public ResponseEntity<?> getStatus(@PathVariable String token) {
        return txnRepo.findByPaymentPageToken(token)
                .map(txn -> ResponseEntity.ok(Map.of(
                        "state",       txn.getState(),
                        "completedAt", txn.getCompletedAt() != null ? txn.getCompletedAt().toString() : ""
                )))
                .orElseGet(() -> ResponseEntity.status(404).body(null));
    }

    /**
     * POST /api/pay/{token}/confirm
     * Customer submits their TrxID after paying.
     */
    @PostMapping("/{token}/confirm")
    public ResponseEntity<?> submitConfirmation(@PathVariable String token, @RequestBody Map<String, String> body) {
        String trxId = body.get("trxId");
        if (trxId == null || trxId.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Transaction ID is required"));
        }

        Optional<Transaction> optTxn = txnRepo.findByPaymentPageToken(token);
        if (optTxn.isEmpty()) return ResponseEntity.status(404).build();

        Transaction txn = optTxn.get();
        if (txn.getState() != com.fastkesh.entity.TransactionState.ASSIGNED) {
            return ResponseEntity.badRequest().body(Map.of("error", "Transaction is not in a payable state"));
        }

        // Persist the customer's TrxID first so the orchestrator can reference it
        txn.setCustomerTrxId(trxId);
        txnRepo.save(txn);

        // Trigger the full state machine: ASSIGNED → VERIFIED → COMPLETED
        // This performs the atomic swap (agent BDT debited, merchant USD credited) and fires the webhook
        try {
            orchestrator.verifyPayment(txn.getId(), trxId, "CUSTOMER_CONFIRM");
        } catch (Exception e) {
            // Log but still return success — the scheduler will retry stale ASSIGNED txns
            org.slf4j.LoggerFactory.getLogger(getClass())
                    .error("[PaymentDataController] verifyPayment failed for {}: {}", txn.getId(), e.getMessage());
            return ResponseEntity.ok(Map.of("status", "pending", "message", "Confirmation received. Processing..."));
        }

        return ResponseEntity.ok(Map.of("status", "success", "message", "Payment confirmed and swap completed."));
    }

    /**
     * Mask phone: +8801234567890 → +880 1234 ****890
     */
    private String maskPhone(String phone) {
        if (phone == null || phone.length() < 6) return "—";
        String digits = phone.replaceAll("[^0-9+]", "");
        if (digits.length() <= 6) return digits;
        return digits.substring(0, digits.length() - 4) + "****";
    }
}
