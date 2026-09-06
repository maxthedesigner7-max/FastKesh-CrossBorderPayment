package com.fastkesh.controller.publicapi;

import com.fastkesh.entity.Transaction;
import com.fastkesh.entity.TransactionState;
import com.fastkesh.provider.BkashClient;
import com.fastkesh.provider.NagadClient;
import com.fastkesh.repository.TransactionRepository;
import com.fastkesh.service.MatchingEngine;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.view.RedirectView;

import java.util.Map;
import java.util.Optional;

/**
 * Official-rail (bKash PGW / Nagad PG) checkout endpoints. Public, like the rest
 * of /api/pay.
 *
 * create -> customer is redirected to the provider (or the mock page) -> pays ->
 * the provider calls /callback -> we execute/verify -> record a {BKASH,NAGAD}_API
 * sighting -> the MatchingEngine matches it by the echoed invoice/order id
 * (== externalId) and completes the swap -> customer is bounced back to /pay/{token}.
 */
@RestController
@RequestMapping("/api/pay")
@RequiredArgsConstructor
@Slf4j
public class ProviderPaymentController {

    private final TransactionRepository txnRepo;
    private final BkashClient bkash;
    private final NagadClient nagad;
    private final MatchingEngine matchingEngine;

    @Value("${app.payment-page.base-url:http://localhost:8080/pay}")
    private String payBase;

    @Value("${app.provider.bkash.mode:mock}")
    private String bkashMode;

    @Value("${app.provider.nagad.mode:mock}")
    private String nagadMode;

    private String origin() { return payBase.replaceAll("/pay/?$", ""); }

    private boolean payable(Transaction txn) {
        return txn.getState() == TransactionState.ASSIGNED
                || txn.getState() == TransactionState.INIT
                || txn.getState() == TransactionState.PENDING_MATCH;
    }

    @PostMapping("/{token}/bkash/create")
    public ResponseEntity<?> create(@PathVariable String token) {
        if (!bkash.isEnabled()) {
            return ResponseEntity.badRequest().body(Map.of("error", "bKash checkout is not enabled"));
        }
        Transaction txn = txnRepo.findByPaymentPageToken(token).orElse(null);
        if (txn == null) return ResponseEntity.status(404).build();
        if (!payable(txn)) {
            return ResponseEntity.badRequest().body(Map.of("error", "Transaction is not in a payable state"));
        }

        var res = bkash.createPayment(txn.getLocalAmount(), txn.getTargetCurrency(),
                txn.getExternalId(), origin() + "/api/pay/bkash/callback");
        txn.setProviderReference(res.paymentId());
        txnRepo.save(txn);
        return ResponseEntity.ok(Map.of("bkashUrl", res.bkashUrl(), "paymentId", res.paymentId()));
    }

    @GetMapping("/bkash/callback")
    public RedirectView callback(@RequestParam(name = "paymentID", required = false) String paymentId,
                                 @RequestParam(name = "status", required = false) String status) {
        if (paymentId == null || "failure".equalsIgnoreCase(status) || "cancel".equalsIgnoreCase(status)) {
            return backTo(paymentId, "bkash", "failed");
        }
        try {
            BkashClient.ExecuteResult ex = bkash.executePayment(paymentId);
            if (!ex.completed()) return backTo(paymentId, "bkash", "failed");

            var sighting = matchingEngine.recordSighting(
                    "BKASH_API", "BKASH", null, null, null,
                    ex.trxId(), ex.amount(), ex.rawJson(), ex.merchantInvoiceNumber());
            matchingEngine.ingestSighting(sighting.getId());
            return backTo(ex.merchantInvoiceNumber(), "bkash", "success");
        } catch (RuntimeException e) {
            log.warn("[bKash] callback for {} failed: {}", paymentId, e.getMessage());
            return backTo(paymentId, "bkash", "failed");
        }
    }

    /** Mock "pay now" page — only served when app.provider.bkash.mode=mock. */
    @GetMapping(value = "/bkash/mock/{paymentId}", produces = MediaType.TEXT_HTML_VALUE)
    @ResponseBody
    public ResponseEntity<String> mockPay(@PathVariable String paymentId, @RequestParam String callback) {
        if (!"mock".equalsIgnoreCase(bkashMode)) return ResponseEntity.notFound().build();
        String ok = callback + "?paymentID=" + paymentId + "&status=success";
        String no = callback + "?paymentID=" + paymentId + "&status=failure";
        String html = "<!doctype html><meta name=viewport content='width=device-width,initial-scale=1'>"
                + "<body style=\"font-family:system-ui;background:#e2136e;color:#fff;display:grid;place-items:center;height:100vh;margin:0\">"
                + "<div style=\"text-align:center;max-width:340px;padding:24px\">"
                + "<div style=\"font-size:22px;font-weight:800;margin-bottom:8px\">bKash (mock)</div>"
                + "<div style=\"opacity:.85;margin-bottom:24px\">paymentID " + paymentId + "</div>"
                + "<a href=\"" + ok + "\" style=\"display:block;background:#fff;color:#e2136e;padding:14px;border-radius:10px;font-weight:800;text-decoration:none;margin-bottom:12px\">Approve payment</a>"
                + "<a href=\"" + no + "\" style=\"display:block;border:1px solid rgba(255,255,255,.5);color:#fff;padding:14px;border-radius:10px;font-weight:700;text-decoration:none\">Decline</a>"
                + "</div></body>";
        return ResponseEntity.ok().contentType(MediaType.TEXT_HTML).body(html);
    }

    // ── Nagad PG ──────────────────────────────────────────────────────────

    @PostMapping("/{token}/nagad/create")
    public ResponseEntity<?> nagadCreate(@PathVariable String token) {
        if (!nagad.isEnabled()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Nagad checkout is not enabled"));
        }
        Transaction txn = txnRepo.findByPaymentPageToken(token).orElse(null);
        if (txn == null) return ResponseEntity.status(404).build();
        if (!payable(txn)) {
            return ResponseEntity.badRequest().body(Map.of("error", "Transaction is not in a payable state"));
        }

        var res = nagad.createPayment(txn.getLocalAmount(), txn.getTargetCurrency(),
                txn.getExternalId(), origin() + "/api/pay/nagad/callback");
        txn.setProviderReference(res.paymentReferenceId());
        txnRepo.save(txn);
        return ResponseEntity.ok(Map.of("nagadUrl", res.nagadUrl(), "paymentRefId", res.paymentReferenceId()));
    }

    @GetMapping("/nagad/callback")
    public RedirectView nagadCallback(@RequestParam(name = "payment_ref_id", required = false) String paymentRefId,
                                      @RequestParam(name = "status", required = false) String status) {
        if (paymentRefId == null || (status != null && !"success".equalsIgnoreCase(status))) {
            return backTo(paymentRefId, "nagad", "failed");
        }
        try {
            NagadClient.VerifyResult v = nagad.verifyPayment(paymentRefId);
            if (!v.completed()) return backTo(paymentRefId, "nagad", "failed");

            var sighting = matchingEngine.recordSighting(
                    "NAGAD_API", "NAGAD", null, null, null,
                    v.trxId(), v.amount(), v.rawJson(), v.orderId());
            matchingEngine.ingestSighting(sighting.getId());
            return backTo(v.orderId(), "nagad", "success");
        } catch (RuntimeException e) {
            log.warn("[Nagad] callback for {} failed: {}", paymentRefId, e.getMessage());
            return backTo(paymentRefId, "nagad", "failed");
        }
    }

    /** Mock "pay now" page — only served when app.provider.nagad.mode=mock. */
    @GetMapping(value = "/nagad/mock/{paymentRefId}", produces = MediaType.TEXT_HTML_VALUE)
    @ResponseBody
    public ResponseEntity<String> nagadMockPay(@PathVariable String paymentRefId, @RequestParam String callback) {
        if (!"mock".equalsIgnoreCase(nagadMode)) return ResponseEntity.notFound().build();
        String ok = callback + "?payment_ref_id=" + paymentRefId + "&status=success";
        String no = callback + "?payment_ref_id=" + paymentRefId + "&status=failure";
        String html = "<!doctype html><meta name=viewport content='width=device-width,initial-scale=1'>"
                + "<body style=\"font-family:system-ui;background:#ec1c24;color:#fff;display:grid;place-items:center;height:100vh;margin:0\">"
                + "<div style=\"text-align:center;max-width:340px;padding:24px\">"
                + "<div style=\"font-size:22px;font-weight:800;margin-bottom:8px\">Nagad (mock)</div>"
                + "<div style=\"opacity:.85;margin-bottom:24px\">payment ref " + paymentRefId + "</div>"
                + "<a href=\"" + ok + "\" style=\"display:block;background:#fff;color:#ec1c24;padding:14px;border-radius:10px;font-weight:800;text-decoration:none;margin-bottom:12px\">Approve payment</a>"
                + "<a href=\"" + no + "\" style=\"display:block;border:1px solid rgba(255,255,255,.5);color:#fff;padding:14px;border-radius:10px;font-weight:700;text-decoration:none\">Decline</a>"
                + "</div></body>";
        return ResponseEntity.ok().contentType(MediaType.TEXT_HTML).body(html);
    }

    private RedirectView backTo(String invoiceOrPaymentId, String provider, String result) {
        String token = null;
        if (invoiceOrPaymentId != null) {
            Optional<Transaction> t = txnRepo.findByExternalId(invoiceOrPaymentId);
            if (t.isEmpty()) t = txnRepo.findByProviderReference(invoiceOrPaymentId);
            token = t.map(Transaction::getPaymentPageToken).orElse(null);
        }
        return new RedirectView(token != null ? origin() + "/pay/" + token + "?" + provider + "=" + result
                : origin() + "/pay/error");
    }
}
