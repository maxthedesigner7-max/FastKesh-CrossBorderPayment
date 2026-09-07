package com.fastkesh.controller.publicapi;

import com.fastkesh.entity.AgentProfile;
import com.fastkesh.entity.Transaction;
import com.fastkesh.entity.TransactionState;
import com.fastkesh.repository.AgentProfileRepository;
import com.fastkesh.repository.TransactionRepository;
import com.fastkesh.provider.BkashClient;
import com.fastkesh.provider.NagadClient;
import com.fastkesh.provider.RocketClient;
import com.fastkesh.service.MatchingEngine;
import com.fastkesh.service.MerchantService;
import com.fastkesh.service.TransactionOrchestrator;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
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
@RestController
@RequestMapping("/api/pay")
@RequiredArgsConstructor
public class PaymentDataController {

    private final TransactionRepository txnRepo;
    private final AgentProfileRepository agentRepo;
    private final com.fastkesh.repository.MerchantRepository merchantRepo;
    private final TransactionOrchestrator orchestrator;
    private final MatchingEngine matchingEngine;
    private final MerchantService merchantService;
    private final BkashClient bkash;
    private final NagadClient nagad;
    private final RocketClient rocket;

    /**
     * Sandbox escape hatch: when true, a customer's unverified claim completes the
     * swap if no sighting matches. Default false — production requires a real
     * sighting (or an agent's manual confirmation).
     */
    @Value("${app.payments.trust-customer-confirm:false}")
    private boolean trustCustomerConfirm;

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
        responseBody.put("provider", txn.getProvider());   // BKASH / NAGAD / ROCKET once known
        responseBody.put("bkashEnabled", bkash.isEnabled());
        responseBody.put("nagadEnabled", nagad.isEnabled());
        responseBody.put("rocketEnabled", rocket.isEnabled());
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
     * Customer tells us they have paid, optionally with their provider TrxID.
     *
     * This never completes the swap on the customer's word alone: it moves the
     * transaction to PENDING_MATCH and asks the MatchingEngine whether a real
     * payment sighting already confirms it. If not, the sighting-arrival trigger
     * or the 10s sweep finishes it; the page keeps polling /status.
     */
    @PostMapping("/{token}/confirm")
    public ResponseEntity<?> submitConfirmation(@PathVariable String token, @RequestBody Map<String, String> body) {
        Optional<Transaction> optTxn = txnRepo.findByPaymentPageToken(token);
        if (optTxn.isEmpty()) return ResponseEntity.status(404).build();

        Transaction txn = optTxn.get();
        if (txn.getState() == TransactionState.COMPLETED) {
            return ResponseEntity.ok(Map.of("status", "success", "message", "Payment already confirmed."));
        }
        if (txn.getState() != TransactionState.ASSIGNED && txn.getState() != TransactionState.PENDING_MATCH) {
            return ResponseEntity.badRequest().body(Map.of("error", "Transaction is not in a payable state"));
        }

        String trxId = body.get("trxId");
        if (trxId != null && !trxId.isBlank()) {
            txn.setCustomerTrxId(trxId.trim());
        }
        boolean firstTransition = txn.getState() == TransactionState.ASSIGNED;
        if (firstTransition) {
            txn.setState(TransactionState.PENDING_MATCH);
        }
        txnRepo.save(txn);

        if (firstTransition) {
            try {
                merchantService.notifyMerchant(txn, "payment.pending");
            } catch (RuntimeException e) {
                org.slf4j.LoggerFactory.getLogger(getClass())
                        .warn("[PaymentDataController] payment.pending webhook failed for {}: {}", txn.getId(), e.getMessage());
            }
        }

        boolean matched = matchingEngine.tryMatchTransaction(txn.getId());

        if (!matched && trustCustomerConfirm) {
            try {
                orchestrator.verifyPayment(txn.getId(), trxId != null ? trxId : "CUSTOMER_CONFIRM", "CUSTOMER_CONFIRM");
                matched = true;
            } catch (RuntimeException e) {
                org.slf4j.LoggerFactory.getLogger(getClass())
                        .warn("[PaymentDataController] trust-mode verify failed for {}: {}", txn.getId(), e.getMessage());
            }
        }

        if (matched) {
            return ResponseEntity.ok(Map.of("status", "success", "message", "Payment confirmed."));
        }
        return ResponseEntity.ok(Map.of(
                "status", "pending",
                "message", "We are confirming your payment. This page will update automatically."));
    }

    /**
     * Mask phone: +8801234567890 +880 1234 ****890
     */
    private String maskPhone(String phone) {
        if (phone == null || phone.length() < 6) return "—";
        String digits = phone.replaceAll("[^0-9+]", "");
        if (digits.length() <= 6) return digits;
        return digits.substring(0, digits.length() - 4) + "****";
    }
}
