package com.fastkesh.controller.merchant;

import org.springframework.data.domain.Sort;
import com.fastkesh.util.Specs;
import com.fastkesh.util.Paging;
import com.fastkesh.dto.response.PageResponse;
import com.fastkesh.entity.*;
import com.fastkesh.repository.*;
import com.fastkesh.service.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Slf4j
@RestController
@RequestMapping("/api/merchant")
@RequiredArgsConstructor
public class MerchantPortalController {

        private final SystemUserRepository userRepo;
        private final MerchantRepository merchantRepo;
        private final TransactionRepository txnRepo;
        private final LedgerService ledgerService;
        private final DisputeService disputeService;
        private final DisputeRepository disputeRepo;
        private final AuditService auditService;
        private final TransactionOrchestrator orchestrator;
        private final MerchantService merchantService;
        private final MerchantWithdrawalRepository withdrawalRepo;
        private final WebhookDeliveryRepository webhookDeliveryRepo;
        private final AnalyticsService analyticsService;
        private final NotificationService notificationService;
        private final com.fastkesh.service.WebhookUrlPolicy webhookUrlPolicy;
        private final com.fastkesh.service.CustomerDirectoryService customerDirectory;
        private final com.fastkesh.repository.LedgerEntryRepository ledgerRepo;

        @GetMapping("/api-config")
        public ResponseEntity<?> getConfig() {
                try {
                        Merchant merchant = getAuthenticatedMerchant();
                        log.info("[MerchantPortal] getConfig() success for: {}", merchant.getBusinessName());

                        Map<String, Object> config = new HashMap<>();
                        // Only the prefix: the secret is shown once, when it is generated.
                        config.put("apiKeyPrefix", merchant.getApiKeyPrefix() != null ? merchant.getApiKeyPrefix() : "");
                        config.put("webhookUrl", merchant.getWebhookUrl() != null ? merchant.getWebhookUrl() : "");
                        config.put("webhookSecret",
                                        merchant.getWebhookSecret() != null ? merchant.getWebhookSecret() : "");
                        config.put("sandboxMode", merchant.isSandboxMode());
                        config.put("allowedIps", merchant.getAllowedIps() != null ? merchant.getAllowedIps() : "");

                        return ResponseEntity.ok(config);
                } catch (Exception e) {
                        log.error("[MerchantPortal] getConfig error: {}", e.getMessage());
                        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                                        .body(Map.of("message", "Internal error in config engine"));
                }
        }

        @PostMapping("/api-key/regenerate")
        public ResponseEntity<?> regenerateApiKey() {
                Merchant merchant = getAuthenticatedMerchant();
                String newKey = merchantService.regenerateApiKey(merchant.getId());
                auditService.log(AuditAction.API_KEY_REGENERATED, "MERCHANT", merchant.getId().toString(),
                                "Manual regeneration");
                return ResponseEntity.ok(Map.of("apiKey", newKey));
        }

        @PostMapping("/webhook")
        public ResponseEntity<?> updateWebhook(@RequestBody Map<String, String> body) {
                Merchant merchant = getAuthenticatedMerchant();
                webhookUrlPolicy.validate(body.get("webhookUrl")); // 400 for internal / non-http targets
                merchant.setWebhookUrl(body.get("webhookUrl"));
                merchantRepo.save(merchant);
                auditService.log(AuditAction.WEBHOOK_UPDATED, "MERCHANT", merchant.getId().toString(),
                                "URL: " + merchant.getWebhookUrl());
                return ResponseEntity.ok(Map.of("message", "Webhook updated"));
        }

        @PostMapping("/security/ips")
        public ResponseEntity<?> updateIps(@RequestBody Map<String, String> body) {
                Merchant merchant = getAuthenticatedMerchant();
                merchant.setAllowedIps(body.get("allowedIps"));
                merchantRepo.save(merchant);
                auditService.log(AuditAction.SECURITY_IPS_UPDATED, "MERCHANT", merchant.getId().toString(),
                                "IPs: " + merchant.getAllowedIps());
                return ResponseEntity.ok(Map.of("message", "IP Whitelist updated"));
        }

        @PostMapping("/sandbox/toggle")
        public ResponseEntity<?> toggleSandbox() {
                Merchant merchant = getAuthenticatedMerchant();
                merchant.setSandboxMode(!merchant.isSandboxMode());
                String newKey = merchantService.regenerateApiKey(merchant.getId());
                merchantRepo.save(merchant);
                return ResponseEntity.ok(Map.of("sandboxMode", merchant.isSandboxMode(), "apiKey", newKey));
        }

        @PostMapping("/fire-test-webhook")
        public ResponseEntity<?> fireTestWebhook() {
                Merchant merchant = getAuthenticatedMerchant();
                if (merchant.getWebhookUrl() == null || merchant.getWebhookUrl().isBlank()) {
                        return ResponseEntity.badRequest().body(Map.of("message", "Configure a Webhook URL first"));
                }

                Transaction testTxn = new Transaction();
                testTxn.setId(UUID.randomUUID());
                testTxn.setMerchantId(merchant.getId());
                testTxn.setExternalId("TEST-" + UUID.randomUUID().toString().substring(0, 8));
                testTxn.setUsdAmount(new BigDecimal("100.00"));
                testTxn.setMetadata("{\"type\":\"test_event\"}");
                testTxn.setState(TransactionState.COMPLETED);

                merchantService.notifyMerchant(testTxn);
                
                return ResponseEntity.ok(Map.of("message", "Test webhook queued for delivery", "id", testTxn.getId()));
        }

        @GetMapping("/dashboard")
        public ResponseEntity<?> getDashboard() {
                Merchant merchant = getAuthenticatedMerchant();
                java.time.LocalDateTime twentyFourHoursAgo = java.time.LocalDateTime.now().minusHours(24);
                Map<String, Object> metrics = analyticsService.getBasicMetrics(merchant.getId(), false, twentyFourHoursAgo);
                Map<String, BigDecimal> corridors = analyticsService.getCorridorDistribution(merchant.getId(), false);
                
                BigDecimal balance = ledgerService.getCurrentBalance(merchant.getId().toString(), "USD");

                // Aggregates in SQL — these used to load the merchant's whole ledger,
                // every payout and every payment on each dashboard load.
                BigDecimal totalEarnings = ledgerRepo.sumCreditsMatching(
                                merchant.getId().toString(), "USD", "Merchant commission");
                BigDecimal totalWithdrawals = withdrawalRepo.sumAmountByMerchantAndStatus(
                                merchant.getId(), WithdrawalStatus.COMPLETED);
                long successfulTxns = txnRepo.countByMerchantIdAndState(merchant.getId(), TransactionState.COMPLETED);

                return ResponseEntity.ok(Map.of(
                                "availableBalance", balance,
                                "totalVolume24h_bdt", metrics.get("totalVolume"),
                                "totalEarnings", totalEarnings,
                                "totalWithdrawals", totalWithdrawals,
                                "successfulTransactions", successfulTxns,
                                "successRate", metrics.get("successRate"),
                                "corridorVolumes", corridors,
                                "businessName", merchant.getBusinessName(),
                                "kycStatus", merchant.isKycVerified() ? "VERIFIED" : "PENDING"));
        }

        /**
         * This merchant's payments, newest first. {@code q}: reference, provider or id.
         * {@code state} takes one state or a comma-separated set, so a view like
         * Deposits can ask for "COMPLETED,VERIFIED" in one page.
         */
        @GetMapping("/transactions")
        public PageResponse<Map<String, Object>> getTransactions(@RequestParam(required = false) Integer page,
                                                                 @RequestParam(required = false) Integer size,
                                                                 @RequestParam(required = false) String state,
                                                                 @RequestParam(required = false) String q) {
                Merchant merchant = getAuthenticatedMerchant();
                var spec = Specs.<Transaction>all(
                                Specs.eq("merchantId", merchant.getId()),
                                Specs.in("state", Paging.parseEnums(TransactionState.class, state, "state")),
                                Specs.search(q, "externalId", "providerReference", "customerTrxId", "id"));
                return PageResponse.of(
                                txnRepo.findAll(spec, Paging.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"))),
                                this::txnRow, paymentSummary(merchant.getId()));
        }

        /** Counts and volume by state, over all of this merchant's payments. */
        private Map<String, Object> paymentSummary(UUID merchantId) {
                Map<String, Long> byState = new java.util.TreeMap<>();
                Map<String, Object> out = new java.util.LinkedHashMap<>();
                long total = 0;
                BigDecimal completedUsd = BigDecimal.ZERO, completedLocal = BigDecimal.ZERO;
                for (Object[] r : txnRepo.summarizeByStateForMerchant(merchantId)) {
                        TransactionState st = (TransactionState) r[0];
                        long n = ((Number) r[1]).longValue();
                        total += n;
                        byState.put(st.name(), n);
                        if (st == TransactionState.COMPLETED) {
                                completedUsd = (BigDecimal) r[2];
                                completedLocal = (BigDecimal) r[3];
                        }
                }
                out.put("total", total);
                out.put("completedUsd", completedUsd);
                out.put("completedLocal", completedLocal);
                out.put("byState", byState);
                return out;
        }

        @PostMapping("/transactions/initiate")
        public ResponseEntity<?> initiateTransaction(@RequestBody Map<String, Object> body) {
                Merchant merchant = getAuthenticatedMerchant();
                BigDecimal usdAmount = new BigDecimal(body.get("usdAmount").toString());
                String targetCurrency = body.getOrDefault("targetCurrency", "BDT").toString();
                String externalId = body.getOrDefault("externalId", UUID.randomUUID().toString()).toString();

                Transaction txn = orchestrator.initiateTransaction(
                                externalId,
                                merchant.getId(),
                                usdAmount,
                                targetCurrency,
                                body.getOrDefault("metadata", "").toString(),
                                body.getOrDefault("redirectUrl", "").toString(),
                                body.getOrDefault("callbackUrl", "").toString());

                auditService.log("TRANSACTION_INITIATED", "TRANSACTION", txn.getId().toString(),
                                "Amount: " + usdAmount + " USD for " + targetCurrency);

                return ResponseEntity.ok(txnRow(txn));
        }

        /** Shape a transaction for the merchant portal — the fields the pages read, plus the hosted-checkout URL. */
        private Map<String, Object> txnRow(Transaction txn) {
                Map<String, Object> m = new HashMap<>();
                m.put("id", txn.getId());
                m.put("paymentId", txn.getId());
                m.put("externalId", txn.getExternalId());
                m.put("state", txn.getState());
                m.put("usdAmount", txn.getUsdAmount());
                m.put("localAmount", txn.getLocalAmount());
                m.put("targetCurrency", txn.getTargetCurrency());
                m.put("fxRate", txn.getFxRate());
                m.put("provider", txn.getProvider());
                m.put("customerTrxId", txn.getCustomerTrxId());
                m.put("failureReason", txn.getFailureReason());
                m.put("redirectUrl", txn.getRedirectUrl());
                m.put("paymentPageToken", txn.getPaymentPageToken());
                m.put("paymentPageUrl", orchestrator.getPaymentPageUrl(txn));
                m.put("expiresAt", txn.getExpiresAt());
                m.put("createdAt", txn.getCreatedAt());
                m.put("completedAt", txn.getCompletedAt());
                return m;
        }

        /** This merchant's disputes, newest first. */
        @GetMapping("/disputes")
        public PageResponse<Dispute> getDisputes(@RequestParam(required = false) Integer page,
                                                 @RequestParam(required = false) Integer size,
                                                 @RequestParam(required = false) String status) {
                Merchant merchant = getAuthenticatedMerchant();
                var spec = Specs.<Dispute>all(
                                Specs.eq("merchantId", merchant.getId()),
                                Specs.eq("status", Paging.parseEnum(com.fastkesh.entity.DisputeStatus.class, status, "status")));
                return PageResponse.of(disputeRepo.findAll(spec,
                                Paging.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"))),
                                com.fastkesh.util.Summaries.counts(disputeRepo.countByStatusForMerchant(merchant.getId())));
        }

        @PostMapping("/disputes")
        public ResponseEntity<?> createDispute(@RequestBody Map<String, String> body) {
                Merchant merchant = getAuthenticatedMerchant();
                UUID transactionId = UUID.fromString(body.get("transactionId"));
                String reason = body.get("reason");

                Dispute dispute = disputeService.createDispute(transactionId, reason, merchant);

                Transaction txn = txnRepo.findById(transactionId).orElseThrow();
                txn.setState(TransactionState.DISPUTED);
                txnRepo.save(txn);

                return ResponseEntity.ok(dispute);
        }

        @GetMapping("/analytics")
        public ResponseEntity<?> getAnalytics() {
                Merchant merchant = getAuthenticatedMerchant();
                List<Map<String, Object>> volumeTrends = analyticsService.getVolumeTrends(merchant.getId(), 30, false);
                Map<String, BigDecimal> corridorDist = analyticsService.getCorridorDistribution(merchant.getId(), false);

                Map<String, Object> response = new HashMap<>();
                response.put("volumeTrends", volumeTrends);
                response.put("corridorDist", corridorDist);
                response.put("totalVolume", analyticsService.getBasicMetrics(merchant.getId(), false, null).get("totalVolume"));

                return ResponseEntity.ok(response);
        }

        @GetMapping("/analytics/forecast")
        public ResponseEntity<?> getForecast() {
                Merchant merchant = getAuthenticatedMerchant();
                return ResponseEntity.ok(analyticsService.getForecast(merchant.getId(), false));
        }

    /** This merchant's webhook deliveries, newest first (it used to stop at the latest 20). */
    @GetMapping("/webhooks/logs")
    public PageResponse<com.fastkesh.entity.WebhookDelivery> getWebhookLogs(
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size,
            @RequestParam(required = false) String status) {
        Merchant merchant = getAuthenticatedMerchant();
        var spec = Specs.<com.fastkesh.entity.WebhookDelivery>all(
                Specs.eq("merchantId", merchant.getId().toString().toLowerCase()),
                Specs.eq("status", status == null || status.isBlank() || status.equalsIgnoreCase("ALL")
                        ? null : status.trim().toUpperCase(java.util.Locale.ROOT)));
        return PageResponse.of(webhookDeliveryRepo.findAll(spec,
                Paging.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"))));
    }

    @GetMapping("/finance/balance")
    public ResponseEntity<?> getBalance() {
        Merchant merchant = getAuthenticatedMerchant();
        BigDecimal balance = ledgerService.getCurrentBalance(merchant.getId().toString(), "USD");
        return ResponseEntity.ok(Map.of("balance", balance, "currency", "USD"));
    }

    @GetMapping("/balances")
    public com.fastkesh.dto.response.BalancesResponse getBalances() {
        Merchant merchant = getAuthenticatedMerchant();
        String acct = merchant.getId().toString();
        var rows = java.util.List.of("USD", "BDT").stream()
                .map(ccy -> new com.fastkesh.dto.response.BalancesResponse.CurrencyBalance(
                        ccy, ledgerService.getCurrentBalance(acct, ccy)))
                .toList();
        return new com.fastkesh.dto.response.BalancesResponse(merchant.getBusinessName(), rows);
    }

    /** Recipients this merchant has paid, grouped and paged in SQL. */
    @GetMapping("/customers")
    public PageResponse<com.fastkesh.dto.response.CustomerView> getCustomers(
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size,
            @RequestParam(required = false) String q) {
        Merchant merchant = getAuthenticatedMerchant();
        return customerDirectory.page(merchant.getId(), null, q, Paging.of(page, size, Sort.unsorted()));
    }

    /** This merchant's customer payouts, newest first. {@code q}: recipient, account or reference. */
    @GetMapping("/withdrawals")
    public PageResponse<MerchantWithdrawal> getWithdrawals(@RequestParam(required = false) Integer page,
                                                           @RequestParam(required = false) Integer size,
                                                           @RequestParam(required = false) String status,
                                                           @RequestParam(required = false) String q) {
        Merchant merchant = getAuthenticatedMerchant();
        var spec = Specs.<MerchantWithdrawal>all(
                Specs.eq("merchantId", merchant.getId()),
                Specs.eq("status", Paging.parseEnum(WithdrawalStatus.class, status, "status")),
                Specs.search(q, "accountName", "accountNumber", "externalId", "id"));
        return PageResponse.of(withdrawalRepo.findAll(spec,
                        Paging.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"))),
                com.fastkesh.util.Summaries.countsAndAmounts(
                        withdrawalRepo.summarizeByStatusAndCurrencyForMerchant(merchant.getId())));
    }

    @PostMapping("/withdrawals")
    public ResponseEntity<?> requestWithdrawal(@RequestBody Map<String, Object> body) {
        Merchant merchant = getAuthenticatedMerchant();
        MerchantService.requireActive(merchant);
        BigDecimal amount = new BigDecimal(body.get("amount").toString());
        if (amount.signum() <= 0) {
            return ResponseEntity.badRequest().body(Map.of("error", "Amount must be greater than zero"));
        }

        MerchantWithdrawal withdrawal = new MerchantWithdrawal();
        withdrawal.setMerchantId(merchant.getId());
        withdrawal.setMerchantName(merchant.getBusinessName());
        withdrawal.setAmount(amount);
        withdrawal.setCurrency("BDT");
        withdrawal.setBankName(body.getOrDefault("bankName", "").toString());
        withdrawal.setAccountNumber(body.getOrDefault("accountNumber", "").toString());
        withdrawal.setAccountName(body.getOrDefault("accountName", "").toString());
        withdrawal.setStatus(WithdrawalStatus.PENDING);
        withdrawalRepo.save(withdrawal);

        auditService.log(AuditAction.WITHDRAWAL_REQUESTED, "MERCHANT_WITHDRAWAL", withdrawal.getId().toString(),
                "Amount: " + amount + " USD");

        notificationService.notifyAdmins("Merchant withdrawal request",
                merchant.getBusinessName() + " requested a " + NotificationService.amt(amount)
                        + " " + withdrawal.getCurrency() + " payout to " + withdrawal.getAccountName() + ".",
                Notification.NotificationType.INFO);

        return ResponseEntity.ok(Map.of("message", "Withdrawal requested", "withdrawal", withdrawal));
    }


    private Merchant getAuthenticatedMerchant() {
                String email = SecurityContextHolder.getContext().getAuthentication().getName();
                return merchantRepo.findByContactEmailIgnoreCase(email)
                                .orElseThrow(() -> new RuntimeException("Merchant profile not found for: " + email));
        }
}
