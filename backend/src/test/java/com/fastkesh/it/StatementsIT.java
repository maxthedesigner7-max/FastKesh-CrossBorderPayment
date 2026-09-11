package com.fastkesh.it;

import com.fastkesh.entity.Transaction;
import com.fastkesh.entity.TransactionState;
import com.fastkesh.entity.WalletSighting;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.Arrays;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

/** The Reports pages' CSV statements: own data only, and they reconcile to the ledger. */
class StatementsIT extends AbstractPipelineIT {

    private ResponseEntity<byte[]> get(String path, String jwt) {
        return rest.exchange(base() + path, HttpMethod.GET, new HttpEntity<>(bearer(jwt)), byte[].class);
    }

    private static List<String> lines(byte[] body) {
        String s = new String(body, StandardCharsets.UTF_8).replace("﻿", "");
        return Arrays.asList(s.split("\r\n"));
    }

    @Test
    void aMerchantStatementListsTheirPaymentsWithTheNetTheLedgerCredited() {
        MerchantCtx merchant = seedMerchant();
        AgentCtx agent = seedAgent("+8801711000301", new BigDecimal("5000"), "stmt-agent@agents.fastkesh.test");
        String email = merchantRepo.findById(merchant.id()).orElseThrow().getContactEmail();
        createLogin(email, "MERCHANT", "merchant-stmt-pw-1");
        createLogin("stmt-agent@agents.fastkesh.test", "AGENT", "agent-stmt-pw-12");

        String ext = "stmt-" + System.nanoTime();
        rest.exchange(base() + "/api/v1/payments", HttpMethod.POST,
                new HttpEntity<>(Map.of("externalId", ext, "amount", 40.00, "targetCurrency", "BDT"), apiKeyAuth(merchant.apiKey())),
                Map.class);
        Transaction txn = txnRepo.findByExternalId(ext).orElseThrow();
        WalletSighting s = matchingEngine.recordSighting("SMS", "BKASH", agent.phone(), "01710000000", "+8801912345678",
                "TRXSTMT" + System.nanoTime(), txn.getLocalAmount(), "stmt");
        assertThat(matchingEngine.ingestSighting(s.getId())).isTrue();
        assertThat(txnRepo.findById(txn.getId()).orElseThrow().getState()).isEqualTo(TransactionState.COMPLETED);

        String mjwt = login(email, "merchant-stmt-pw-1", "MERCHANT");
        String today = LocalDate.now().toString();
        ResponseEntity<byte[]> res = get("/api/merchant/reports/transactions?from=" + today + "&to=" + today, mjwt);

        assertThat(res.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(res.getHeaders().getContentType().toString()).startsWith("text/csv");
        assertThat(res.getHeaders().getFirst("Content-Disposition")).contains("fastkesh-transaction-statement_" + today);
        List<String> rows = lines(res.getBody());
        assertThat(rows.get(0)).startsWith("Created at,Payment ID,Your reference,Status");
        String row = rows.stream().filter(l -> l.contains(ext)).findFirst().orElseThrow();
        assertThat(row).contains("COMPLETED");

        // Net credited in the statement == what the ledger says the merchant has.
        BigDecimal balance = ledgerService.getCurrentBalance(merchant.id().toString(), "USD");
        String[] cols = row.split(",");
        assertThat(new BigDecimal(cols[9])).isEqualByComparingTo(balance);
        assertThat(new BigDecimal(cols[8]).add(new BigDecimal(cols[9]))).isEqualByComparingTo("40");

        // The agent's float ledger for the same day shows the swap legs.
        String ajwt = login("stmt-agent@agents.fastkesh.test", "agent-stmt-pw-12", "AGENT");
        List<String> ledger = lines(get("/api/agent/reports/float-ledger", ajwt).getBody());
        assertThat(ledger.get(0)).startsWith("Posted at,Currency,Type,Amount,Balance after");
        assertThat(ledger).anyMatch(l -> l.contains("Principal settlement"));

        // Each portal only reaches its own reports.
        assertThat(get("/api/merchant/reports/transactions", ajwt).getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN);
        assertThat(get("/api/admin/reports/transactions", mjwt).getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN);
    }

    @Test
    void badRequestsAreRejectedClearly() {
        MerchantCtx merchant = seedMerchant();
        String email = merchantRepo.findById(merchant.id()).orElseThrow().getContactEmail();
        createLogin(email, "MERCHANT", "merchant-stmt-pw-2");
        String jwt = login(email, "merchant-stmt-pw-2", "MERCHANT");

        assertThat(get("/api/merchant/reports/everything", jwt).getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
        assertThat(get("/api/merchant/reports/transactions?from=2024-01-01&to=2026-01-01", jwt).getStatusCode())
                .isEqualTo(HttpStatus.BAD_REQUEST);
        assertThat(get("/api/merchant/reports/transactions?from=2026-02-01&to=2026-01-01", jwt).getStatusCode())
                .isEqualTo(HttpStatus.BAD_REQUEST);
    }

    @Test
    void adminPlatformExportsWork() {
        createLogin("reports-admin@fastkesh.test", "SUPER_ADMIN", "reports-admin-pw-1");
        String jwt = login("reports-admin@fastkesh.test", "reports-admin-pw-1", "SUPER_ADMIN");
        for (String type : List.of("transactions", "settlements", "commissions", "reconciliation")) {
            ResponseEntity<byte[]> res = get("/api/admin/reports/" + type, jwt);
            assertThat(res.getStatusCode()).as(type).isEqualTo(HttpStatus.OK);
            assertThat(lines(res.getBody()).get(0)).as(type).isNotBlank();
        }
    }
}
