package com.fastkesh.it;

import com.fastkesh.entity.Transaction;
import com.fastkesh.entity.WalletSighting;
import com.fastkesh.service.LedgerIntegrityService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import java.math.BigDecimal;
import java.sql.Timestamp;
import java.time.LocalDateTime;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

class LedgerIntegrityIT extends AbstractPipelineIT {

    @Autowired LedgerIntegrityService integrity;

    private Transaction completedPayment(MerchantCtx merchant, AgentCtx agent) {
        String ext = "integrity-" + System.nanoTime();
        rest.exchange(base() + "/api/v1/payments", HttpMethod.POST,
                new HttpEntity<>(Map.of("externalId", ext, "amount", 30.00, "targetCurrency", "BDT"), apiKeyAuth(merchant.apiKey())),
                Map.class);
        Transaction txn = txnRepo.findByExternalId(ext).orElseThrow();
        WalletSighting s = matchingEngine.recordSighting("SMS", "BKASH", agent.phone(), "01710000000", "+8801912345678",
                "TRXINT" + System.nanoTime(), txn.getLocalAmount(), "integrity");
        assertThat(matchingEngine.ingestSighting(s.getId())).isTrue();
        return txn;
    }

    private void rawEntry(UUID txnId, String account, String type, String amount, String balanceAfter) {
        jdbc.update("INSERT INTO ledger_entries (id, transaction_id, account_id, account_type, entry_type, currency, "
                        + "amount, balance_after, description, created_at) VALUES (?, ?, ?, 'MERCHANT', ?, 'USD', ?, ?, 'tampered', ?)",
                UUID.randomUUID(), txnId, account, type, new BigDecimal(amount), new BigDecimal(balanceAfter),
                Timestamp.valueOf(LocalDateTime.now().plusSeconds(1)));
    }

    @Test
    void aHealthyLedgerPasses() {
        completedPayment(seedMerchant(), seedAgent("+8801711000401", new BigDecimal("5000")));

        LedgerIntegrityService.Report r = integrity.check();

        assertThat(r.ok()).isTrue();
        assertThat(r.entriesChecked()).isGreaterThanOrEqualTo(4); // float seed + the swap
    }

    @Test
    void aBrokenRunningBalanceIsCaughtAndNamed() {
        MerchantCtx merchant = seedMerchant();
        completedPayment(merchant, seedAgent("+8801711000402", new BigDecimal("5000")));
        BigDecimal balance = ledgerService.getCurrentBalance(merchant.id().toString(), "USD");

        // A credit of 10 whose balance_after claims +100 — what a stale-cache write would leave behind.
        rawEntry(null, merchant.id().toString(), "CREDIT", "10", balance.add(new BigDecimal("100")).toPlainString());

        LedgerIntegrityService.Report r = integrity.check();
        assertThat(r.ok()).isFalse();
        assertThat(r.chainBreakCount()).isEqualTo(1);
        assertThat(r.chainBreaks().get(0).accountId()).isEqualTo(merchant.id().toString());
        assertThat(r.chainBreaks().get(0).expected()).isEqualByComparingTo(balance.add(BigDecimal.TEN));
    }

    @Test
    void aDoublePostedSwapIsCaught() {
        MerchantCtx merchant = seedMerchant();
        Transaction txn = completedPayment(merchant, seedAgent("+8801711000403", new BigDecimal("5000")));
        BigDecimal balance = ledgerService.getCurrentBalance(merchant.id().toString(), "USD");

        // A consistent extra credit on the same payment (chain intact, swap count wrong).
        rawEntry(txn.getId(), merchant.id().toString(), "CREDIT", "5", balance.add(new BigDecimal("5")).toPlainString());

        LedgerIntegrityService.Report r = integrity.check();
        assertThat(r.chainBreakCount()).isZero();
        assertThat(r.swapAnomalyCount()).isEqualTo(1);
        assertThat(r.swapAnomalies().get(0).transactionId()).isEqualTo(txn.getId());

        // Surfaced to admins, and in the ops alerts.
        createLogin("integrity-admin@fastkesh.test", "SUPER_ADMIN", "integrity-admin-pw1");
        String jwt = login("integrity-admin@fastkesh.test", "integrity-admin-pw1", "SUPER_ADMIN");
        ResponseEntity<Map> api = rest.exchange(base() + "/api/admin/ledger/integrity/run", HttpMethod.POST,
                new HttpEntity<>(Map.of(), bearer(jwt)), Map.class);
        assertThat(api.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(api.getBody().get("ok")).isEqualTo(false);
        ResponseEntity<Map> ops = rest.exchange(base() + "/api/admin/observability", HttpMethod.GET,
                new HttpEntity<>(bearer(jwt)), Map.class);
        assertThat(ops.getBody().get("alerts").toString()).contains("Ledger integrity");
    }
}
