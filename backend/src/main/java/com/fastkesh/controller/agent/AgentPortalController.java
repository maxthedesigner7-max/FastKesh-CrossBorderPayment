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
    
    public AgentPortalController(SystemUserRepository userRepo, 
                                 AgentProfileRepository agentRepo, 
                                 TransactionRepository txnRepo, 
                                 LedgerService ledgerService,
                                 TransactionOrchestrator orchestrator,
                                 com.fastkesh.repository.AgentCommissionRepository commissionRepo,
                                 MerchantWithdrawalRepository withdrawalRepo,
                                 MerchantRepository merchantRepo,
                                 AuditService auditService,
                                 com.fastkesh.service.AnalyticsService analyticsService) {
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

    @GetMapping("/customers")
    public List<com.fastkesh.dto.response.CustomerView> getCustomers() {
        AgentProfile agent = resolveAgent();
        if (agent == null) return List.of();
        return com.fastkesh.controller.admin.AdminCustomerController.aggregate(
                withdrawalRepo.findByAssignedAgentId(agent.getId()));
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

        Optional<AgentProfile> agentOpt = agentRepo.findByEmailIgnoreCase(user.getEmail());
        if (agentOpt.isEmpty()) {
            agentOpt = agentRepo.findByFullNameIgnoreCase(user.getFullName());
        }

        AgentProfile agent = agentOpt.orElse(null);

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
        
        // Calculate REAL commission from ledger entries
        List<LedgerEntry> entries = ledgerService.getEntriesForAccount(accountId, "USD");
        BigDecimal commissionEarned = entries.stream()
                .filter(e -> e.getDescription().toLowerCase().contains("commission"))
                .map(LedgerEntry::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        
        List<Transaction> allTxns = txnRepo.findByAssignedAgentIdOrderByCreatedAtDesc(agent.getId());
                
        LocalDateTime startOfDay = LocalDateTime.now().withHour(0).withMinute(0).withSecond(0);
        long todayCustomers = allTxns.stream()
                .filter(t -> t.getCreatedAt().isAfter(startOfDay))
                .count();

        List<Map<String, Object>> recent = allTxns.stream()
                .sorted((t1, t2) -> t2.getCreatedAt().compareTo(t1.getCreatedAt()))
                .limit(5)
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
        BigDecimal todayCommission = entries.stream()
                .filter(e -> e.getDescription().toLowerCase().contains("commission") && e.getCreatedAt().isAfter(startOfDay))
                .map(LedgerEntry::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
                
        BigDecimal weekCommission = entries.stream()
                .filter(e -> e.getDescription().toLowerCase().contains("commission") && e.getCreatedAt().isAfter(startOfWeek))
                .map(LedgerEntry::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        List<Map<String, Object>> recentWithdrawals = withdrawalRepo.findByAssignedAgentId(agent.getId())
                .stream()
                .sorted((w1, w2) -> w2.getCreatedAt().compareTo(w1.getCreatedAt()))
                .limit(5)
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

    @GetMapping("/commissions")
    public ResponseEntity<?> getCommissionHistory() {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        Optional<SystemUser> userOpt = userRepo.findByEmailIgnoreCase(email);
        if (userOpt.isEmpty()) return ResponseEntity.status(401).build();

        Optional<AgentProfile> agentOpt = agentRepo.findByEmailIgnoreCase(userOpt.get().getEmail());

        if (agentOpt.isEmpty()) return ResponseEntity.ok(List.of());

        List<LedgerEntry> entries = ledgerService.getEntriesForAccount(agentOpt.get().getId().toString(), "USD");
        List<LedgerEntry> commissions = entries.stream()
                .filter(e -> e.getDescription().toLowerCase().contains("commission"))
                .collect(Collectors.toList());

        return ResponseEntity.ok(commissions);
    }

    @PostMapping("/transactions/{id}/verify")
    public ResponseEntity<?> verifyTransaction(@PathVariable java.util.UUID id, @RequestBody Map<String, String> body) {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        Optional<SystemUser> userOpt = userRepo.findByEmailIgnoreCase(email);
        
        if (userOpt.isEmpty()) return ResponseEntity.status(401).build();

        Optional<AgentProfile> agentOpt = agentRepo.findByEmailIgnoreCase(userOpt.get().getEmail());
        if (agentOpt.isEmpty()) {
            agentOpt = agentRepo.findByFullNameIgnoreCase(userOpt.get().getFullName());
        }

        if (agentOpt.isEmpty()) return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        
        String providerReference = body.getOrDefault("providerReference", "manual-verify");
        String provider = body.getOrDefault("provider", "Agent App");

        try {
            // Throws a domain exception if the transaction doesn't exist or isn't in ASSIGNED state.
            Transaction verified = orchestrator.verifyPayment(id, providerReference, provider);
            return ResponseEntity.ok(Map.of("message", "Transaction verified and atomic swap complete", "transactionId", verified.getId()));
        } catch (IllegalStateException | IllegalArgumentException | java.util.NoSuchElementException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }
    @GetMapping("/transactions")
    public ResponseEntity<?> getTransactions() {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        Optional<SystemUser> userOpt = userRepo.findByEmailIgnoreCase(email);
        if (userOpt.isEmpty()) return ResponseEntity.status(401).build();

        Optional<AgentProfile> agentOpt = agentRepo.findByEmailIgnoreCase(userOpt.get().getEmail());

        if (agentOpt.isEmpty()) return ResponseEntity.ok(List.of());

        AgentProfile agent = agentOpt.get();
        List<Map<String, Object>> txns = txnRepo.findByAssignedAgentIdOrderByCreatedAtDesc(agent.getId()).stream()
                .map(t -> {
                    Map<String, Object> map = new HashMap<>();
                    map.put("id", ((Object) t.getId()));
                    map.put("externalId", t.getExternalId());
                    
                    String merchantName = "Unknown Merchant";
                    if (t.getMerchantId() != null) {
                        merchantName = merchantRepo.findById(t.getMerchantId())
                            .map(m -> m.getBusinessName())
                            .orElse("Unknown Merchant");
                    }
                    map.put("merchantName", merchantName);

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
                    BigDecimal agentRate = agent.getCommissionRate().divide(new BigDecimal("100"), 4, RoundingMode.HALF_UP);
                    BigDecimal commission = spread.multiply(agentRate).setScale(4, RoundingMode.HALF_UP);
                    map.put("commission", commission);
                    
                    return map;
                })
                .collect(Collectors.toList());

        return ResponseEntity.ok(txns);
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

    @GetMapping("/merchant-withdrawals")
    public ResponseEntity<?> getMerchantWithdrawals() {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        Optional<SystemUser> userOpt = userRepo.findByEmailIgnoreCase(email);
        if (userOpt.isEmpty()) return ResponseEntity.status(401).build();

        Optional<AgentProfile> agentOpt = agentRepo.findByEmailIgnoreCase(userOpt.get().getEmail());
        if (agentOpt.isEmpty()) return ResponseEntity.ok(List.of());

        List<com.fastkesh.entity.MerchantWithdrawal> withdrawals = withdrawalRepo.findByAssignedAgentId(agentOpt.get().getId());
        
        List<Map<String, Object>> mapped = withdrawals.stream()
                .sorted((w1, w2) -> w2.getCreatedAt().compareTo(w1.getCreatedAt()))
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
                    map.put("createdAt", w.getCreatedAt() != null ? w.getCreatedAt().toString() : null);
                    map.put("processedAt", w.getProcessedAt() != null ? w.getProcessedAt().toString() : null);
                    return map;
                })
                .collect(Collectors.toList());

        return ResponseEntity.ok(mapped);
    }

    @GetMapping("/earnings")
    public ResponseEntity<?> getEarnings() {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        Optional<com.fastkesh.entity.SystemUser> userOpt = userRepo.findByEmailIgnoreCase(email);
        if (userOpt.isEmpty()) return ResponseEntity.status(401).build();

        Optional<com.fastkesh.entity.AgentProfile> agentOpt = agentRepo.findByEmailIgnoreCase(userOpt.get().getEmail());

        if (agentOpt.isEmpty()) return ResponseEntity.status(HttpStatus.NOT_FOUND).build();
        com.fastkesh.entity.AgentProfile agent = agentOpt.get();

        List<com.fastkesh.entity.AgentCommission> commissions = commissionRepo.findByAgentIdOrderByCreatedAtDesc(agent.getId());
        
        BigDecimal totalEarned = commissions.stream()
                .map(com.fastkesh.entity.AgentCommission::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        java.time.LocalDateTime startOfDay = java.time.LocalDateTime.now().withHour(0).withMinute(0).withSecond(0);
        BigDecimal todayEarned = commissions.stream()
                .filter(c -> c.getCreatedAt().isAfter(startOfDay))
                .map(com.fastkesh.entity.AgentCommission::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        Map<String, Object> response = new HashMap<>();
        response.put("totalEarned", totalEarned);
        response.put("todayEarned", todayEarned);
        response.put("totalSwaps", commissions.size());
        response.put("history", commissions.stream().limit(20).collect(Collectors.toList()));
        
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

    @PostMapping("/confirm/{token}")
    public ResponseEntity<?> confirmPayment(@PathVariable String token, @RequestBody Map<String, String> body) {
        try {
            java.util.UUID id = orchestrator.getTransactionByToken(token).getId();
            Transaction completed = orchestrator.verifyPayment(id, body.get("providerReference"), body.get("provider"));
            auditService.log("AGENT_CONFIRM_PAYMENT", "TRANSACTION", completed.getId().toString(), "Agent confirmed receipt via token");
            return ResponseEntity.ok(Map.of("status", "COMPLETED", "message", "Payment confirmed"));
        } catch (IllegalStateException | IllegalArgumentException | java.util.NoSuchElementException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }
}
