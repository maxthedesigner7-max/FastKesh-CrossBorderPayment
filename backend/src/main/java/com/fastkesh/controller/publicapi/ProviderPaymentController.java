package com.fastkesh.controller.publicapi;

import com.fastkesh.entity.Transaction;
import com.fastkesh.entity.TransactionState;
import com.fastkesh.provider.BkashClient;
import com.fastkesh.provider.NagadClient;
import com.fastkesh.provider.RocketClient;
import com.fastkesh.repository.TransactionRepository;
import com.fastkesh.service.MatchingEngine;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.view.RedirectView;
import org.springframework.web.util.HtmlUtils;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.Map;
import java.util.Optional;
import java.util.regex.Pattern;

/**
 * Official-rail (bKash PGW / Nagad PG / Rocket) checkout endpoints. Public, like
 * the rest of /api/pay.
 *
 * create -> customer is redirected to the provider (or the mock page) -> pays ->
 * the provider calls /callback -> we execute/verify -> record a
 * {BKASH,NAGAD,ROCKET}_API sighting -> the MatchingEngine matches it by the
 * echoed invoice/order id and completes the swap -> customer is bounced back to
 * /pay/{token}.
 *
 * <p>The invoice/order id sent to the provider is the payment's own id, which is
 * unique across the platform — not the merchant's externalId, which is unique per
 * merchant only and so could name another merchant's payment.
 */
@RestController
@RequestMapping("/api/pay")
@RequiredArgsConstructor
@Slf4j
public class ProviderPaymentController {

    private final TransactionRepository txnRepo;
    private final BkashClient bkash;
    private final NagadClient nagad;
    private final RocketClient rocket;
    private final MatchingEngine matchingEngine;

    @Value("${app.payment-page.base-url:http://localhost:8080/pay}")
    private String payBase;

    @Value("${app.provider.bkash.mode:mock}")
    private String bkashMode;

    @Value("${app.provider.nagad.mode:mock}")
    private String nagadMode;

    @Value("${app.provider.rocket.mode:mock}")
    private String rocketMode;

    private String origin() { return payBase.replaceAll("/pay/?$", ""); }

    private boolean payable(Transaction txn) {
        return txn.getState() == TransactionState.ASSIGNED
                || txn.getState() == TransactionState.INIT
                || txn.getState() == TransactionState.PENDING_MATCH;
    }

    /** What the mock clients mint as a payment reference (e.g. MOCK-1a2b…, MOCKNGD-…). */
    private static final Pattern MOCK_REF = Pattern.compile("[A-Za-z0-9-]{1,64}");

    /** Nothing on a mock page loads or runs anything: inline styles and plain links only. */
    private static final String MOCK_PAGE_CSP =
            "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";

    /**
     * Shared markup for the three mock "pay now" pages. Served only in mock mode and
     * only for a rail that is switched on. Its links always lead back to our own
     * callback for that rail: nothing in the request decides where they point, and
     * the reference is checked and escaped before it is shown.
     */
    private ResponseEntity<String> mockPayPage(boolean mockMode, boolean railEnabled, String provider, String label,
                                               String brand, String refParam, String ref) {
        if (!mockMode || !railEnabled || ref == null || !MOCK_REF.matcher(ref).matches()) {
            return ResponseEntity.notFound().build();
        }
        String back = origin() + "/api/pay/" + provider + "/callback?" + refParam + "="
                + URLEncoder.encode(ref, StandardCharsets.UTF_8);
        String ok = HtmlUtils.htmlEscape(back + "&status=success");
        String no = HtmlUtils.htmlEscape(back + "&status=failure");
        String html = "<!doctype html><meta name=viewport content='width=device-width,initial-scale=1'>"
                + "<body style=\"font-family:system-ui;background:" + brand + ";color:#fff;display:grid;place-items:center;height:100vh;margin:0\">"
                + "<div style=\"text-align:center;max-width:340px;padding:24px\">"
                + "<div style=\"font-size:22px;font-weight:800;margin-bottom:8px\">" + label + " (mock)</div>"
                + "<div style=\"opacity:.85;margin-bottom:24px\">ref " + HtmlUtils.htmlEscape(ref) + "</div>"
                + "<a href=\"" + ok + "\" style=\"display:block;background:#fff;color:" + brand + ";padding:14px;border-radius:10px;font-weight:800;text-decoration:none;margin-bottom:12px\">Approve payment</a>"
                + "<a href=\"" + no + "\" style=\"display:block;border:1px solid rgba(255,255,255,.5);color:#fff;padding:14px;border-radius:10px;font-weight:700;text-decoration:none\">Decline</a>"
                + "</div></body>";
        return ResponseEntity.ok().contentType(MediaType.TEXT_HTML)
                .header("Content-Security-Policy", MOCK_PAGE_CSP)
                .body(html);
    }

    /** The invoice / order id a rail echoes back: the payment's own, platform-unique id. */
    private static String providerInvoice(Transaction txn) {
        return txn.getId().toString();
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
                providerInvoice(txn), origin() + "/api/pay/bkash/callback");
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

    /** Mock "pay now" page — only served when app.provider.bkash.mode=mock and bKash is enabled. */
    @GetMapping(value = "/bkash/mock/{paymentId}", produces = MediaType.TEXT_HTML_VALUE)
    @ResponseBody
    public ResponseEntity<String> mockPay(@PathVariable String paymentId) {
        return mockPayPage("mock".equalsIgnoreCase(bkashMode), bkash.isEnabled(),
                "bkash", "bKash", "#e2136e", "paymentID", paymentId);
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
                providerInvoice(txn), origin() + "/api/pay/nagad/callback");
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

    /** Mock "pay now" page — only served when app.provider.nagad.mode=mock and Nagad is enabled. */
    @GetMapping(value = "/nagad/mock/{paymentRefId}", produces = MediaType.TEXT_HTML_VALUE)
    @ResponseBody
    public ResponseEntity<String> nagadMockPay(@PathVariable String paymentRefId) {
        return mockPayPage("mock".equalsIgnoreCase(nagadMode), nagad.isEnabled(),
                "nagad", "Nagad", "#ec1c24", "payment_ref_id", paymentRefId);
    }

    // ── Rocket (DBBL) ─────────────────────────────────────────────────────

    @PostMapping("/{token}/rocket/create")
    public ResponseEntity<?> rocketCreate(@PathVariable String token) {
        if (!rocket.isEnabled()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Rocket checkout is not enabled"));
        }
        Transaction txn = txnRepo.findByPaymentPageToken(token).orElse(null);
        if (txn == null) return ResponseEntity.status(404).build();
        if (!payable(txn)) {
            return ResponseEntity.badRequest().body(Map.of("error", "Transaction is not in a payable state"));
        }

        var res = rocket.createPayment(txn.getLocalAmount(), txn.getTargetCurrency(),
                providerInvoice(txn), origin() + "/api/pay/rocket/callback");
        txn.setProviderReference(res.reference());
        txnRepo.save(txn);
        return ResponseEntity.ok(Map.of("rocketUrl", res.rocketUrl(), "reference", res.reference()));
    }

    @GetMapping("/rocket/callback")
    public RedirectView rocketCallback(@RequestParam(name = "reference", required = false) String reference,
                                       @RequestParam(name = "status", required = false) String status) {
        if (reference == null || (status != null && !"success".equalsIgnoreCase(status))) {
            return backTo(reference, "rocket", "failed");
        }
        try {
            RocketClient.VerifyResult v = rocket.verifyPayment(reference);
            if (!v.completed()) return backTo(reference, "rocket", "failed");

            var sighting = matchingEngine.recordSighting(
                    "ROCKET_API", "ROCKET", null, null, null,
                    v.trxId(), v.amount(), v.rawJson(), v.orderId());
            matchingEngine.ingestSighting(sighting.getId());
            return backTo(v.orderId(), "rocket", "success");
        } catch (RuntimeException e) {
            log.warn("[Rocket] callback for {} failed: {}", reference, e.getMessage());
            return backTo(reference, "rocket", "failed");
        }
    }

    /** Mock "pay now" page — only served when app.provider.rocket.mode=mock and Rocket is enabled. */
    @GetMapping(value = "/rocket/mock/{reference}", produces = MediaType.TEXT_HTML_VALUE)
    @ResponseBody
    public ResponseEntity<String> rocketMockPay(@PathVariable String reference) {
        return mockPayPage("mock".equalsIgnoreCase(rocketMode), rocket.isEnabled(),
                "rocket", "Rocket", "#8c3494", "reference", reference);
    }

    private RedirectView backTo(String invoiceOrPaymentId, String provider, String result) {
        String token = null;
        if (invoiceOrPaymentId != null) {
            Optional<Transaction> t = txnRepo.findByProviderInvoice(invoiceOrPaymentId);
            if (t.isEmpty()) t = txnRepo.findByProviderReference(invoiceOrPaymentId);
            token = t.map(Transaction::getPaymentPageToken).orElse(null);
        }
        return new RedirectView(token != null ? origin() + "/pay/" + token + "?" + provider + "=" + result
                : origin() + "/pay/error");
    }
}
