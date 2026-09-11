package com.fastkesh.service;

import com.fastkesh.entity.AgentCommission;
import com.fastkesh.entity.AgentProfile;
import com.fastkesh.entity.BankDeposit;
import com.fastkesh.entity.LedgerEntry;
import com.fastkesh.entity.LedgerEntryType;
import com.fastkesh.entity.Merchant;
import com.fastkesh.entity.MerchantWithdrawal;
import com.fastkesh.entity.PayoutRequest;
import com.fastkesh.entity.Transaction;
import com.fastkesh.entity.TransactionState;
import com.fastkesh.repository.AgentCommissionRepository;
import com.fastkesh.repository.AgentProfileRepository;
import com.fastkesh.repository.BankDepositRepository;
import com.fastkesh.repository.LedgerEntryRepository;
import com.fastkesh.repository.MerchantRepository;
import com.fastkesh.repository.MerchantWithdrawalRepository;
import com.fastkesh.repository.PayoutRequestRepository;
import com.fastkesh.repository.TransactionRepository;
import com.fastkesh.util.Csv;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * Downloadable statements (CSV) for the three portals' Reports pages.
 *
 * <p>Every statement is bounded by a date range (inclusive days, at most a year)
 * and built from the same records the portals show — for merchants the net
 * credited per payment comes straight from the ledger, so a statement always
 * reconciles to the balance.
 */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class StatementService {

    static final int MAX_DAYS = 366;

    private final TransactionRepository txnRepo;
    private final LedgerEntryRepository ledgerRepo;
    private final PayoutRequestRepository payoutRepo;
    private final MerchantWithdrawalRepository withdrawalRepo;
    private final AgentCommissionRepository commissionRepo;
    private final BankDepositRepository depositRepo;
    private final MerchantRepository merchantRepo;
    private final AgentProfileRepository agentRepo;

    public record Statement(String filename, byte[] csv, int rows) {}

    /** [from 00:00, to+1 00:00). Defaults to the last 30 days. */
    public record Range(LocalDate fromDate, LocalDate toDate) {
        public static Range of(LocalDate from, LocalDate to) {
            LocalDate t = to != null ? to : LocalDate.now();
            LocalDate f = from != null ? from : t.minusDays(29);
            if (f.isAfter(t)) throw new IllegalArgumentException("'from' must be on or before 'to'.");
            if (ChronoUnit.DAYS.between(f, t) + 1 > MAX_DAYS) {
                throw new IllegalArgumentException("A statement can cover at most " + MAX_DAYS + " days.");
            }
            return new Range(f, t);
        }
        LocalDateTime start() { return fromDate.atStartOfDay(); }
        LocalDateTime end() { return toDate.plusDays(1).atStartOfDay(); }
        String suffix() { return fromDate + "_to_" + toDate; }
    }

    // ── Merchant ──────────────────────────────────────────────────────────────

    public Statement merchant(UUID merchantId, String type, Range r) {
        return switch (type) {
            case "transactions" -> merchantTransactions(merchantId, r);
            case "settlements" -> merchantSettlements(merchantId, r);
            case "payouts" -> merchantPayouts(merchantId, r);
            default -> throw unknown(type);
        };
    }

    private Statement merchantTransactions(UUID merchantId, Range r) {
        List<Transaction> txns = txnRepo.findByMerchantIdAndCreatedAtBetweenOrderByCreatedAtAsc(merchantId, r.start(), r.end());
        Map<UUID, BigDecimal> credited = creditedTo(merchantId.toString(),
                txns.stream().filter(t -> t.getState() == TransactionState.COMPLETED).map(Transaction::getId).toList());

        Csv csv = new Csv().row("Created at", "Payment ID", "Your reference", "Status", "Amount (USD)",
                "Customer paid", "Currency", "FX rate", "Fee (USD)", "Net credited (USD)",
                "Provider", "Provider reference", "Completed at");
        for (Transaction t : txns) {
            BigDecimal net = credited.get(t.getId());
            BigDecimal fee = net != null && t.getUsdAmount() != null ? t.getUsdAmount().subtract(net) : null;
            csv.row(t.getCreatedAt(), t.getId(), t.getExternalId(), t.getState(), t.getUsdAmount(),
                    t.getLocalAmount(), t.getTargetCurrency(), t.getFxRate(), fee, net,
                    t.getProvider(), t.getProviderReference(), t.getCompletedAt());
        }
        return done("transaction-statement", r, csv);
    }

    private Statement merchantSettlements(UUID merchantId, Range r) {
        Csv csv = new Csv().row("Requested at", "Settlement ID", "Amount (USD)", "Network", "To address",
                "Status", "Transaction hash", "Confirmed at", "Failure reason");
        for (PayoutRequest p : payoutRepo.findByMerchantIdAndCreatedAtBetweenOrderByCreatedAtAsc(merchantId, r.start(), r.end())) {
            csv.row(p.getRequestedAt() != null ? p.getRequestedAt() : p.getCreatedAt(), p.getId(), p.getAmountUsd(),
                    p.getNetwork(), p.getToAddress(), p.getStatus(), p.getTxHash(), p.getConfirmedAt(), p.getFailureReason());
        }
        return done("settlement-statement", r, csv);
    }

    private Statement merchantPayouts(UUID merchantId, Range r) {
        Csv csv = new Csv().row("Requested at", "Payout ID", "Your reference", "Amount", "Currency",
                "Recipient", "Account", "Bank / wallet", "Status", "Processed at", "Notes");
        for (MerchantWithdrawal w : withdrawalRepo.findByMerchantIdAndCreatedAtBetweenOrderByCreatedAtAsc(merchantId, r.start(), r.end())) {
            csv.row(w.getCreatedAt(), w.getId(), w.getExternalId(), w.getAmount(), w.getCurrency(),
                    w.getAccountName(), w.getAccountNumber(), w.getBankName(), w.getStatus(), w.getProcessedAt(), w.getNotes());
        }
        return done("payout-register", r, csv);
    }

    // ── Agent ─────────────────────────────────────────────────────────────────

    public Statement agent(UUID agentId, String type, Range r) {
        return switch (type) {
            case "commissions" -> agentCommissions(agentId, r);
            case "float-ledger" -> agentFloatLedger(agentId, r);
            case "activity" -> agentActivity(agentId, r);
            default -> throw unknown(type);
        };
    }

    private Statement agentCommissions(UUID agentId, Range r) {
        Csv csv = new Csv().row("Earned at", "Transaction ID", "Commission", "Currency", "Status");
        for (AgentCommission c : commissionRepo.findByAgentIdAndCreatedAtBetweenOrderByCreatedAtAsc(agentId, r.start(), r.end())) {
            csv.row(c.getCreatedAt(), c.getTransactionId(), c.getAmount(), c.getCurrency(), c.getStatus());
        }
        return done("commission-statement", r, csv);
    }

    private Statement agentFloatLedger(UUID agentId, Range r) {
        Csv csv = new Csv().row("Posted at", "Currency", "Type", "Amount", "Balance after", "Description",
                "Transaction ID", "Reference");
        for (LedgerEntry e : ledgerRepo.findByAccountIdAndCreatedAtBetweenOrderByCreatedAtAscSeqAsc(agentId.toString(), r.start(), r.end())) {
            csv.row(e.getCreatedAt(), e.getCurrency(), e.getEntryType() == LedgerEntryType.CREDIT ? "Credit" : "Debit",
                    e.getAmount(), e.getBalanceAfter(), e.getDescription(), e.getTransactionId(), e.getReference());
        }
        return done("float-ledger", r, csv);
    }

    private Statement agentActivity(UUID agentId, Range r) {
        record Row(LocalDateTime at, String kind, Object ref, BigDecimal local, String ccy, BigDecimal usd, Object status) {}
        List<Row> rows = new ArrayList<>();
        for (Transaction t : txnRepo.findByAssignedAgentIdAndCreatedAtBetweenOrderByCreatedAtAsc(agentId, r.start(), r.end())) {
            rows.add(new Row(t.getCreatedAt(), "Customer deposit", t.getExternalId(), t.getLocalAmount(),
                    t.getTargetCurrency(), t.getUsdAmount(), t.getState()));
        }
        for (MerchantWithdrawal w : withdrawalRepo.findByAssignedAgentIdAndCreatedAtBetweenOrderByCreatedAtAsc(agentId, r.start(), r.end())) {
            rows.add(new Row(w.getCreatedAt(), "Customer payout", w.getId(), w.getAmount(), w.getCurrency(), null, w.getStatus()));
        }
        rows.sort(Comparator.comparing(Row::at, Comparator.nullsFirst(Comparator.naturalOrder())));

        Csv csv = new Csv().row("Date", "Activity", "Reference", "Local amount", "Currency", "Amount (USD)", "Status");
        rows.forEach(x -> csv.row(x.at(), x.kind(), x.ref(), x.local(), x.ccy(), x.usd(), x.status()));
        return done("activity-report", r, csv);
    }

    // ── Admin ─────────────────────────────────────────────────────────────────

    public Statement admin(String type, Range r) {
        return switch (type) {
            case "transactions" -> adminTransactions(r);
            case "settlements" -> adminSettlementSummary(r);
            case "commissions" -> adminCommissions(r);
            case "reconciliation" -> adminReconciliation(r);
            default -> throw unknown(type);
        };
    }

    private Statement adminTransactions(Range r) {
        Map<UUID, String> merchants = merchantNames();
        Map<UUID, String> agents = agentNames();
        Csv csv = new Csv().row("Created at", "Transaction ID", "External ID", "Merchant", "Agent", "Status",
                "Amount (USD)", "Local amount", "Currency", "FX rate", "Spread (USD)", "Provider",
                "Provider reference", "Completed at", "Failure reason");
        for (Transaction t : txnRepo.findByCreatedAtBetweenOrderByCreatedAtAsc(r.start(), r.end())) {
            csv.row(t.getCreatedAt(), t.getId(), t.getExternalId(), merchants.get(t.getMerchantId()),
                    agents.get(t.getAssignedAgentId()), t.getState(), t.getUsdAmount(), t.getLocalAmount(),
                    t.getTargetCurrency(), t.getFxRate(), t.getSpread(), t.getProvider(), t.getProviderReference(),
                    t.getCompletedAt(), t.getFailureReason());
        }
        return done("transactions", r, csv);
    }

    /** Completed volume per day and corridor (target currency), by completion date. */
    private Statement adminSettlementSummary(Range r) {
        record Key(LocalDate day, String ccy) {}
        record Agg(long count, BigDecimal usd, BigDecimal local, BigDecimal spread) {
            Agg plus(Transaction t) {
                return new Agg(count + 1, usd.add(nz(t.getUsdAmount())), local.add(nz(t.getLocalAmount())),
                        spread.add(nz(t.getSpread())));
            }
        }
        Map<Key, Agg> byDay = new TreeMap<>(Comparator.comparing(Key::day).thenComparing(Key::ccy));
        for (Transaction t : txnRepo.findByStateAndCompletedAtBetweenOrderByCompletedAtAsc(TransactionState.COMPLETED, r.start(), r.end())) {
            byDay.merge(new Key(t.getCompletedAt().toLocalDate(), t.getTargetCurrency()),
                    new Agg(0, BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO).plus(t),
                    (a, b) -> new Agg(a.count() + b.count(), a.usd().add(b.usd()), a.local().add(b.local()), a.spread().add(b.spread())));
        }
        Csv csv = new Csv().row("Date", "Corridor", "Completed payments", "Volume (USD)", "Volume (local)", "Spread (USD)");
        byDay.forEach((k, a) -> csv.row(k.day(), "USD→" + k.ccy(), a.count(), a.usd(), a.local(), a.spread()));
        return done("settlement-summary", r, csv);
    }

    private Statement adminCommissions(Range r) {
        Map<UUID, String> agents = agentNames();
        Map<UUID, List<AgentCommission>> byAgent = commissionRepo.findByCreatedAtBetween(r.start(), r.end()).stream()
                .collect(Collectors.groupingBy(AgentCommission::getAgentId));
        Csv csv = new Csv().row("Agent", "Agent ID", "Transactions", "Commission (USD)");
        byAgent.entrySet().stream()
                .sorted(Comparator.comparing(e -> agents.getOrDefault(e.getKey(), "")))
                .forEach(e -> csv.row(agents.get(e.getKey()), e.getKey(), e.getValue().size(),
                        e.getValue().stream().map(AgentCommission::getAmount).reduce(BigDecimal.ZERO, BigDecimal::add)));
        return done("agent-commissions", r, csv);
    }

    private Statement adminReconciliation(Range r) {
        Map<UUID, String> agents = agentNames();
        Csv csv = new Csv().row("Ingested at", "Bank reference", "Amount", "Currency", "Status", "Matched agent",
                "Agent reference", "Processed at", "Rejection reason");
        for (BankDeposit d : depositRepo.findByCreatedAtBetweenOrderByCreatedAtAsc(r.start(), r.end())) {
            csv.row(d.getCreatedAt(), d.getBankTxnId(), d.getAmount(), d.getCurrency(), d.getStatus(),
                    agents.get(d.getMatchedAgentId()), d.getAgentReference(), d.getProcessedAt(), d.getRejectionReason());
        }
        return done("bank-reconciliation", r, csv);
    }

    // ── helpers ───────────────────────────────────────────────────────────────

    /** Sum of ledger credits to {@code accountId} per transaction (chunked IN). */
    private Map<UUID, BigDecimal> creditedTo(String accountId, List<UUID> txnIds) {
        Map<UUID, BigDecimal> out = new HashMap<>();
        for (int i = 0; i < txnIds.size(); i += 1000) {
            for (Object[] row : ledgerRepo.sumCreditsByTransaction(accountId, txnIds.subList(i, Math.min(i + 1000, txnIds.size())))) {
                out.put((UUID) row[0], (BigDecimal) row[1]);
            }
        }
        return out;
    }

    private Map<UUID, String> merchantNames() {
        return merchantRepo.findAll().stream().collect(Collectors.toMap(Merchant::getId, Merchant::getBusinessName, (a, b) -> a));
    }

    private Map<UUID, String> agentNames() {
        return agentRepo.findAll().stream().collect(Collectors.toMap(AgentProfile::getId, AgentProfile::getFullName, (a, b) -> a));
    }

    private static BigDecimal nz(BigDecimal v) {
        return v != null ? v : BigDecimal.ZERO;
    }

    private static Statement done(String name, Range r, Csv csv) {
        return new Statement("fastkesh-" + name + "_" + r.suffix() + ".csv", csv.toBytes(), csv.rows() - 1);
    }

    private static IllegalArgumentException unknown(String type) {
        return new IllegalArgumentException("Unknown report: " + type);
    }
}
