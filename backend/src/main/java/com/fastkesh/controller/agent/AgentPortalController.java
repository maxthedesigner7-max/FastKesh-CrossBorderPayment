package com.fastkesh.controller.agent;

import com.fastkesh.entity.SystemUser;
import com.fastkesh.entity.AgentProfile;
import com.fastkesh.entity.LedgerEntry;
import com.fastkesh.entity.Transaction;
import com.fastkesh.repository.SystemUserRepository;
import com.fastkesh.repository.AgentProfileRepository;
import com.fastkesh.repository.TransactionRepository;
import com.fastkesh.repository.MerchantWithdrawalRepository;
import com.fastkesh.repository.MerchantRepository;
import com.fastkesh.service.LedgerService;
import com.fastkesh.service.TransactionOrchestrator;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

import org.springframework.web.bind.annotation.CrossOrigin;
import com.fastkesh.service.AuditService;

@RestController
@RequestMapping("/api/agent")
public class AgentPortalController {

    private final SystemUserRepository userRepo;
    private final AgentProfileRepository agentRepo;
    private final TransactionRepository txnRepo;
    private final LedgerService ledgerService;
    private final TransactionOrchestrator orchestrator;
    private final com.fastkesh.repository.AgentCommissionRepository commissionRepo;
    private final MerchantWithdrawalRepository withdrawalRepo;
    private final MerchantRepository merchantRepo;
    private final AuditService auditService;
    private final com.fastkesh.service.AnalyticsService analyticsService;
    private final com.fastkesh.repository.LedgerEntryRepository ledgerRepo;
    private final com.fastkesh.service.CustomerDirectoryService customerDirectory;
    
    public AgentPortalController(SystemUserRepository userRepo, 
                                 AgentProfileRepository agentRepo, 
                                 TransactionRepository txnRepo, 
                                 LedgerService ledgerService,
                                 TransactionOrchestrator orchestrator,
                                 com.fastkesh.repository.AgentCommissionRepository commissionRepo,
                                 MerchantWithdrawalRepository withdrawalRepo,
                                 MerchantRepository merchantRepo,
                                 AuditService auditService,
                                 com.fastkesh.service.AnalyticsService analyticsService,
                                 com.fastkesh.repository.LedgerEntryRepository ledgerRepo,
                                 com.fastkesh.service.CustomerDirectoryService customerDirectory) {
        this.userRepo = userRepo;
        this.agentRepo = agentRepo;
        this.txnRepo = txnRepo;
        this.ledgerService = ledgerService;
        this.orchestrator = orchestrator;
        this.commissionRepo = commissionRepo;
        this.withdrawalRepo = withdrawalRepo;
        this.merchantRepo = merchantRepo;
        this.auditService = auditService;
        this.analyticsService = analyticsService;
        this.ledgerRepo = ledgerRepo;
        this.customerDirectory = customerDirectory;
    }

    @GetMapping("/balances")
    public com.fastkesh.dto.response.BalancesResponse getBalances() {
        AgentProfile agent = resolveAgent();
        String acct = agent != null ? agent.getId().toString() : "unknown";
        var rows = List.of("USD", "BDT").stream()
                .map(ccy -> new com.fastkesh.dto.response.BalancesResponse.CurrencyBalance(
                        ccy, agent != null ? ledgerService.getCurrentBalance(acct, ccy) : java.math.BigDecimal.ZERO))
                .toList();
        return new com.fastkesh.dto.response.BalancesResponse(
                agent != null ? agent.getFullName() : "Agent", rows);
    }

    /** Recipients this agent has delivered to, grouped and paged in SQL. */
    @GetMapping("/customers")
    public com.fastkesh.dto.response.PageResponse<com.fastkesh.dto.response.CustomerView> getCustomers(
            @org.springframework.web.bind.annotation.RequestParam(required = false) Integer page,
            @org.springframework.web.bind.annotation.RequestParam(required = false) Integer size,
            @org.springframework.web.bind.annotation.RequestParam(required = false) String q) {
        AgentProfile agent = resolveAgent();
        var pageable = com.fastkesh.util.Paging.of(page, size, org.springframework.data.domain.Sort.unsorted());
        if (agent == null) {
            return new com.fastkesh.dto.response.PageResponse<>(List.of(), 0, pageable.getPageSize(), 0, 0, null);
        }
        return customerDirectory.page(null, agent.getId(), q, pageable);
    }

    /**
     * The agent's SMS-forwarder app pings this every few minutes so the matcher
     * knows the forwarder is alive and can prefer this agent for new payments.
     */
    @PostMapping("/heartbeat")
    public ResponseEntity<?> heartbeat() {
        AgentProfile agent = resolveAgent();
        if (agent == null) return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        agent.setLastHeartbeat(LocalDateTime.now());
        agentRepo.save(agent);
        return ResponseEntity.ok(Map.of("ok", true, "at", agent.getLastHeartbeat().toString()));
    }

    private AgentProfile resolveAgent() {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        return userRepo.findByEmailIgnoreCase(email)
                .flatMap(u -> agentRepo.findByEmailIgnoreCase(u.getEmail()))
                .orElse(null);
    }

    @GetMapping("/dashboard")
    public ResponseEntity<?> getDashboard() {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        Optional<SystemUser> userOpt = userRepo.findByEmailIgnoreCase(email);
        
        if (userOpt.isEmpty()) return ResponseEntity.status(401).build();
        SystemUser user = userOpt.get();

        // Identity is the login email only — never a display-name lookalike.
        AgentProfile agent = agentRepo.findByEmailIgnoreCase(user.getEmail()).orElse(null);

        if (agent == null) {
            return ResponseEntity.ok(Map.of(
                "currentBalance", 0.00,
                "floatLimit", 10000.00,
                "commissionEarned", 0.00,
                "todayCustomers", 0,
                "recentTransactions", List.of()
            ));
        }

        String accountId = agent.getId().toString();
        BigDecimal balance = ledgerService.getCurrentBalance(accountId, "USD");
        
        // Commission and counts come from SQL aggregates; the dashboard used to load
        // this agent's entire ledger and every transaction they had ever been assigned.
        LocalDateTime startOfDay = LocalDateTime.now().withHour(0).withMinute(0).withSecond(0);
        BigDecimal commissionEarned = ledgerRepo.sumCreditsMatching(accountId, "USD", "commission");
        long todayCustomers = txnRepo.countByAssignedAgentIdAndCreatedAtAfter(agent.getId(), startOfDay);

        List<Map<String, Object>> recent = txnRepo.findTop5ByAssignedAgentIdOrderByCreatedAtDesc(agent.getId())
                .stream()
                .map(t -> {
                    Map<String, Object> map = new HashMap<>();
                    map.put("id", ((Object) t.getId()));
                    String extId = t.getExternalId() != null ? t.getExternalId() : "TXN-NEW";
                    map.put("customer", extId.substring(0, Math.min(extId.length(), 8)));
                    
                    String merchantName = "Unknown Merchant";
                    if (t.getMerchantId() != null) {
                        merchantName = merchantRepo.findById(t.getMerchantId())
                            .map(m -> m.getBusinessName())
                            .orElse("Unknown Merchant");
                    }
                    map.put("merchantName", merchantName);

                    map.put("amount", t.getLocalAmount() != null ? t.getLocalAmount() : BigDecimal.ZERO);
                    map.put("currency", "BDT");
                    map.put("usdAmount", t.getUsdAmount() != null ? t.getUsdAmount() : BigDecimal.ZERO);
                    
                    // Agent commission = spread * (agent.commissionRate / 100), default 3%
                    BigDecimal spread = t.getSpread() != null ? t.getSpread() : BigDecimal.ZERO;
                    BigDecimal agentRate = agent.getCommissionRate().divide(new BigDecimal("100"), 4, RoundingMode.HALF_UP);
                    BigDecimal commissionCut = spread.multiply(agentRate).setScale(4, RoundingMode.HALF_UP);
                    map.put("commission", commissionCut);
                    
                    map.put("status", t.getState() != null ? t.getState().name() : "UNKNOWN");
                    map.put("provider", t.getProvider() != null ? t.getProvider() : "Direct");
                    map.put("time", t.getCreatedAt() != null ? t.getCreatedAt().toString() : LocalDateTime.now().toString());
                    return map;
                })
                .collect(Collectors.toList());

        // Calculate commission subsets
        LocalDateTime startOfWeek = LocalDateTime.now().with(java.time.DayOfWeek.MONDAY).withHour(0).withMinute(0);
        BigDecimal todayCommission = ledgerRepo.sumCreditsMatchingSince(accountId, "USD", "commission", startOfDay);
        BigDecimal weekCommission = ledgerRepo.sumCreditsMatchingSince(accountId, "USD", "commission", startOfWeek);

        List<Map<String, Object>> recentWithdrawals = withdrawalRepo.findTop5ByAssignedAgentIdOrderByCreatedAtDesc(agent.getId())
                .stream()
                .map(w -> {
                    Map<String, Object> map = new HashMap<>();
                    map.put("id", w.getId());
                    map.put("merchantName", w.getMerchantName());
                    map.put("amount", w.getAmount());
                    map.put("currency", w.getCurrency());
                    map.put("bankName", w.getBankName());
                    map.put("accountNumber", w.getAccountNumber());
                    map.put("accountName", w.getAccountName());
                    map.put("status", w.getStatus().name());
                    map.put("time", w.getCreatedAt() != null ? w.getCreatedAt().toString() : LocalDateTime.now().toString());
                    return map;
                })
                .collect(Collectors.toList());

        Map<String, Object> res = new HashMap<>();
        res.put("currentBalance", balance);
        res.put("floatLimit", agent.getFloatLimitUsd());
        res.put("commissionEarned", commissionEarned);
        res.put("todayCommission", todayCommission);
        res.put("weekCommission", weekCommission);
        res.put("todayCustomers", todayCustomers);
        res.put("recentTransactions", recent);
        res.put("recentWithdrawals", recentWithdrawals);
        res.put("agentName", agent.getFullName());
        res.put("location", agent.getCountryCode() + " Branch");
        
        return ResponseEntity.ok(res);
    }

    /** Commission credits on this agent's float, newest first. */
    @GetMapping("/commissions")
    public com.fastkesh.dto.response.PageResponse<LedgerEntry> getCommissionHistory(
            @org.springframework.web.bind.annotation.RequestParam(required = false) Integer page,
            @org.springframework.web.bind.annotation.RequestParam(required = false) Integer size) {
        AgentProfile agent = resolveAgent();
        var pageable = com.fastkesh.util.Paging.of(page, size, org.springframework.data.domain.Sort.by(
                org.springframework.data.domain.Sort.Direction.DESC, "createdAt", "seq"));
        if (agent == null) {
            return new com.fastkesh.dto.response.PageResponse<>(List.of(), 0, pageable.getPageSize(), 0, 0, null);
        }
        var spec = com.fastkesh.util.Specs.<LedgerEntry>all(
                com.fastkesh.util.Specs.eq("accountId", agent.getId().toString()),
                com.fastkesh.util.Specs.eq("currency", "USD"),
                com.fastkesh.util.Specs.search("commission", "description"));
        return com.fastkesh.dto.response.PageResponse.of(ledgerRepo.findAll(spec, pageable));
    }

    /**
     * The agent confirms they received the customer's local payment. Only the agent
     * the transaction is assigned to may do this — the swap debits <em>their</em> USD
     * float — and only while it is still open (completing an expired payment is an
     * admin-only override).
     */
    @PostMapping("/transactions/{id}/verify")
    public ResponseEntity<?> verifyTransaction(@PathVariable java.util.UUID id,
                                               @RequestBody(required = false) Map<String, String> body) {
        AgentProfile agent = resolveAgent();
        if (agent == null) return ResponseEntity.status(HttpStatus.FORBIDDEN).build();

        Transaction txn = txnRepo.findById(id).orElse(null);
        if (txn == null || !agent.getId().equals(txn.getAssignedAgentId())) {
            // Same answer for "missing" and "someone else's" — don't confirm other agents' ids.
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "Transaction not found"));
        }
        if (txn.getState() != com.fastkesh.entity.TransactionState.ASSIGNED
                && txn.getState() != com.fastkesh.entity.TransactionState.PENDING_MATCH) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of("error", "Transaction is " + txn.getState() + " and can no longer be confirmed"));
        }

        Map<String, String> b = body != null ? body : Map.of();
        String providerReference = b.getOrDefault("providerReference", "manual-verify");
        String provider = b.getOrDefault("provider", "Agent App");

        try {
            Transaction verified = orchestrator.verifyPayment(id, providerReference, provider);
            auditService.log("AGENT_CONFIRM_PAYMENT", "TRANSACTION", id.toString(),
                    "Agent " + agent.getFullName() + " confirmed receipt. Ref: " + providerReference);
            return ResponseEntity.ok(Map.of("message", "Transaction verified and atomic swap complete", "transactionId", verified.getId()));
        } catch (IllegalStateException | IllegalArgumentException | java.util.NoSuchElementException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    /** Payments assigned to this agent, newest first. {@code q}: reference or provider. */
    @GetMapping("/transactions")
    public com.fastkesh.dto.response.PageResponse<Map<String, Object>> getTransactions(
            @org.springframework.web.bind.annotation.RequestParam(required = false) Integer page,
            @org.springframework.web.bind.annotation.RequestParam(required = false) Integer size,
            @org.springframework.web.bind.annotation.RequestParam(required = false) String state,
            @org.springframework.web.bind.annotation.RequestParam(required = false) String q) {
        AgentProfile agent = resolveAgent();
        var pageable = com.fastkesh.util.Paging.of(page, size,
                org.springframework.data.domain.Sort.by(org.springframework.data.domain.Sort.Direction.DESC, "createdAt"));
        if (agent == null) {
            return new com.fastkesh.dto.response.PageResponse<>(List.of(), 0, pageable.getPageSize(), 0, 0, null);
        }

        var spec = com.fastkesh.util.Specs.<Transaction>all(
                com.fastkesh.util.Specs.eq("assignedAgentId", agent.getId()),
                com.fastkesh.util.Specs.eq("state", com.fastkesh.util.Paging.parseEnum(
                        com.fastkesh.entity.TransactionState.class, state, "state")),
                com.fastkesh.util.Specs.search(q, "externalId", "providerReference", "customerTrxId", "id"));
        var rows = txnRepo.findAll(spec, pageable);

        // Merchant names for this page only — not one lookup per row of the whole history.
        Map<java.util.UUID, String> merchantNames = merchantRepo.findAllById(rows.getContent().stream()
                        .map(Transaction::getMerchantId).filter(java.util.Objects::nonNull).distinct().toList())
                .stream().collect(Collectors.toMap(m -> m.getId(), m -> m.getBusinessName(), (a, b) -> a));
        BigDecimal agentRate = agent.getCommissionRate().divide(new BigDecimal("100"), 4, RoundingMode.HALF_UP);

        return com.fastkesh.dto.response.PageResponse.of(rows, t -> {
            Map<String, Object> map = new HashMap<>();
            map.put("id", ((Object) t.getId()));
            map.put("externalId", t.getExternalId());
            map.put("merchantName", merchantNames.getOrDefault(t.getMerchantId(), "Unknown Merchant"));
            map.put("usdAmount", t.getUsdAmount());
            map.put("localAmount", t.getLocalAmount());
            map.put("targetCurrency", t.getTargetCurrency());
            map.put("fxRate", t.getFxRate());
            map.put("state", t.getState() != null ? t.getState().name() : "UNKNOWN");
            map.put("provider", t.getProvider());
            map.put("providerReference", t.getProviderReference());
            map.put("createdAt", t.getCreatedAt() != null ? t.getCreatedAt().toString() : null);
            map.put("completedAt", t.getCompletedAt() != null ? t.getCompletedAt().toString() : null);
            // Agent commission = spread * (agent.commissionRate / 100), default 3%
            BigDecimal spread = t.getSpread() != null ? t.getSpread() : BigDecimal.ZERO;
            map.put("commission", spread.multiply(agentRate).setScale(4, RoundingMode.HALF_UP));
            return map;
        }, paymentSummary(agent.getId()));
    }

    /** Counts, USD and local volume by state, over every payment assigned to this agent. */
    private Map<String, Object> paymentSummary(java.util.UUID agentId) {
        Map<String, Long> byState = new java.util.TreeMap<>();
        Map<String, java.math.BigDecimal> localByState = new java.util.TreeMap<>();
        long total = 0;
        for (Object[] r : txnRepo.summarizeByStateForAgent(agentId)) {
            String st = String.valueOf(r[0]);
            long n = ((Number) r[1]).longValue();
            total += n;
            byState.put(st, n);
            localByState.put(st, (BigDecimal) r[3]);
        }
        Map<String, Object> out = new java.util.LinkedHashMap<>();
        out.put("total", total);
        out.put("byState", byState);
        out.put("localByState", localByState);
        return out;
    }

    /**
     * POST /api/agent/merchant-withdrawals/{id}/confirm
     *
     * Agent confirms they have physically sent the BDT to the customer's mobile number.
     * This marks the withdrawal as ready for admin approval (reverse atomic swap).
     */
    @PostMapping("/merchant-withdrawals/{id}/confirm")
    public ResponseEntity<?> confirmCashOutDelivery(@PathVariable java.util.UUID id,
                                                     @RequestBody(required = false) Map<String, String> body) {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        Optional<SystemUser> userOpt = userRepo.findByEmailIgnoreCase(email);
        if (userOpt.isEmpty()) return ResponseEntity.status(401).build();

        Optional<AgentProfile> agentOpt = agentRepo.findByEmailIgnoreCase(userOpt.get().getEmail());
        if (agentOpt.isEmpty()) return ResponseEntity.status(HttpStatus.FORBIDDEN).build();

        AgentProfile agent = agentOpt.get();
        com.fastkesh.entity.MerchantWithdrawal w = withdrawalRepo.findById(id).orElse(null);

        if (w == null) return ResponseEntity.status(404).body(Map.of("error", "Payout not found"));
        if (!agent.getId().equals(w.getAssignedAgentId())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("error", "This payout is not assigned to you"));
        }
        if (w.getStatus() != com.fastkesh.entity.WithdrawalStatus.PENDING) {
            return ResponseEntity.badRequest().body(Map.of("error", "Payout is not in PENDING state"));
        }

        String providerRef = body != null ? body.getOrDefault("providerReference", "") : "";
        String note = "Agent confirmed BDT delivery at " + LocalDateTime.now()
                + (providerRef.isBlank() ? "" : " | Mobile TrxID: " + providerRef);
        w.setNotes(note);
        withdrawalRepo.save(w);

        auditService.log("AGENT_CONFIRM_CASHOUT", "MERCHANT_WITHDRAWAL", id.toString(),
            "Agent " + agent.getFullName() + " confirmed BDT delivery. Ref: " + providerRef);

        return ResponseEntity.ok(Map.of(
            "status", "confirmed",
            "message", "Delivery confirmed. Admin will complete the settlement.",
            "payoutId", id
        ));
    }

    /** Customer payouts assigned to this agent, newest first. */
    @GetMapping("/merchant-withdrawals")
    public com.fastkesh.dto.response.PageResponse<Map<String, Object>> getMerchantWithdrawals(
            @org.springframework.web.bind.annotation.RequestParam(required = false) Integer page,
            @org.springframework.web.bind.annotation.RequestParam(required = false) Integer size,
            @org.springframework.web.bind.annotation.RequestParam(required = false) String status,
            @org.springframework.web.bind.annotation.RequestParam(required = false) String q) {
        AgentProfile agent = resolveAgent();
        var pageable = com.fastkesh.util.Paging.of(page, size,
                org.springframework.data.domain.Sort.by(org.springframework.data.domain.Sort.Direction.DESC, "createdAt"));
        if (agent == null) {
            return new com.fastkesh.dto.response.PageResponse<>(List.of(), 0, pageable.getPageSize(), 0, 0, null);
        }
        var spec = com.fastkesh.util.Specs.<com.fastkesh.entity.MerchantWithdrawal>all(
                com.fastkesh.util.Specs.eq("assignedAgentId", agent.getId()),
                com.fastkesh.util.Specs.eq("status", com.fastkesh.util.Paging.parseEnum(
                        com.fastkesh.entity.WithdrawalStatus.class, status, "status")),
                com.fastkesh.util.Specs.search(q, "merchantName", "accountName", "accountNumber", "id"));
        return com.fastkesh.dto.response.PageResponse.of(withdrawalRepo.findAll(spec, pageable), w -> {
            Map<String, Object> map = new HashMap<>();
            map.put("id", w.getId());
            map.put("merchantName", w.getMerchantName());
            map.put("amount", w.getAmount());
            map.put("currency", w.getCurrency());
            map.put("bankName", w.getBankName());
            map.put("accountNumber", w.getAccountNumber());
            map.put("accountName", w.getAccountName());
            map.put("status", w.getStatus().name());
            map.put("createdAt", w.getCreatedAt() != null ? w.getCreatedAt().toString() : null);
            map.put("processedAt", w.getProcessedAt() != null ? w.getProcessedAt().toString() : null);
            return map;
        }, com.fastkesh.util.Summaries.countsAndAmounts(
                withdrawalRepo.summarizeByStatusAndCurrencyForAgent(agent.getId())));
    }

    /** Commission totals (SQL aggregates) plus a page of the history. */
    @GetMapping("/earnings")
    public ResponseEntity<?> getEarnings(@org.springframework.web.bind.annotation.RequestParam(required = false) Integer page,
                                         @org.springframework.web.bind.annotation.RequestParam(required = false) Integer size) {
        AgentProfile agent = resolveAgent();
        if (agent == null) return ResponseEntity.status(HttpStatus.NOT_FOUND).build();

        java.time.LocalDateTime startOfDay = java.time.LocalDateTime.now().withHour(0).withMinute(0).withSecond(0);
        List<Object[]> totalRows = commissionRepo.totalsForAgent(agent.getId());
        Object[] totals = totalRows.isEmpty() ? new Object[] { BigDecimal.ZERO, 0L } : totalRows.get(0);
        BigDecimal totalEarned = totals[0] == null ? BigDecimal.ZERO : new BigDecimal(totals[0].toString());
        long totalSwaps = totals[1] == null ? 0 : ((Number) totals[1]).longValue();
        BigDecimal todayEarned = commissionRepo.sumForAgentSince(agent.getId(), startOfDay);

        var history = commissionRepo.findAll(
                com.fastkesh.util.Specs.<com.fastkesh.entity.AgentCommission>eq("agentId", agent.getId()),
                com.fastkesh.util.Paging.of(page, size == null ? 20 : size,
                        org.springframework.data.domain.Sort.by(org.springframework.data.domain.Sort.Direction.DESC, "createdAt")));

        Map<String, Object> response = new HashMap<>();
        response.put("totalEarned", totalEarned);
        response.put("todayEarned", todayEarned == null ? BigDecimal.ZERO : todayEarned);
        response.put("totalSwaps", totalSwaps);
        response.put("history", com.fastkesh.dto.response.PageResponse.of(history));

        return ResponseEntity.ok(response);
    }

    @GetMapping("/analytics/forecast")
    public ResponseEntity<?> getForecast() {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        Optional<SystemUser> userOpt = userRepo.findByEmailIgnoreCase(email);
        if (userOpt.isEmpty()) return ResponseEntity.status(401).build();

        Optional<AgentProfile> agentOpt = agentRepo.findByEmailIgnoreCase(userOpt.get().getEmail());

        if (agentOpt.isEmpty()) return ResponseEntity.status(HttpStatus.NOT_FOUND).build();
        AgentProfile agent = agentOpt.get();

        return ResponseEntity.ok(analyticsService.getForecast(agent.getId(), false));
    }
}
