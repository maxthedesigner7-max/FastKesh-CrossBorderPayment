package com.fastkesh.dto.webhook;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fastkesh.entity.Transaction;
import com.fastkesh.entity.TransactionState;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

class PaymentEventPayloadTest {

    private final ObjectMapper om = new ObjectMapper();

    private Transaction txn() {
        Transaction t = new Transaction();
        t.setId(UUID.randomUUID());
        t.setExternalId("ord-1");
        t.setUsdAmount(new BigDecimal("12.00"));
        t.setLocalAmount(new BigDecimal("1371.91"));
        t.setTargetCurrency("BDT");
        t.setFxRate(new BigDecimal("113.99"));
        t.setProvider("BKASH");
        t.setProviderReference("SMS_AUTO");
        t.setCustomerTrxId("ABC123DEF4");
        t.setAssignedAgentId(UUID.randomUUID());
        t.setState(TransactionState.COMPLETED);
        return t;
    }

    @Test
    void metadataWithQuotesNewlinesAndBackslashesStaysValidJson() throws Exception {
        Transaction t = txn();
        t.setMetadata("{\"order\":\"A\\B\"}\nline2 \"quoted\" \\ end");

        String json = om.writeValueAsString(PaymentEventPayload.from(t, "payment.succeeded", 1_700_000_000L));
        JsonNode node = om.readTree(json); // throws if invalid

        assertThat(node.get("event").asText()).isEqualTo("payment.succeeded");
        assertThat(node.get("status").asText()).isEqualTo("succeeded");
        assertThat(node.get("metadata").asText()).isEqualTo(t.getMetadata());
        assertThat(node.get("amount").decimalValue()).isEqualByComparingTo("12.00");
        assertThat(node.get("localAmount").decimalValue()).isEqualByComparingTo("1371.91");
        assertThat(node.get("provider").asText()).isEqualTo("BKASH");
        assertThat(node.get("timestamp").asLong()).isEqualTo(1_700_000_000L);
    }

    @Test
    void failureReasonOnlyPresentOnFailedEvent() throws Exception {
        Transaction t = txn();
        t.setState(TransactionState.EXPIRED);
        t.setFailureReason("No matching payment was received within the time window");

        JsonNode ok = om.readTree(om.writeValueAsString(PaymentEventPayload.from(t, "payment.succeeded", 1L)));
        assertThat(ok.has("failureReason")).isFalse(); // NON_NULL drops it

        JsonNode failed = om.readTree(om.writeValueAsString(PaymentEventPayload.from(t, "payment.failed", 1L)));
        assertThat(failed.get("status").asText()).isEqualTo("failed");
        assertThat(failed.get("failureReason").asText()).contains("No matching payment");
    }

    @Test
    void pendingEventMapsToPendingStatus() throws Exception {
        JsonNode n = om.readTree(om.writeValueAsString(PaymentEventPayload.from(txn(), "payment.pending", 1L)));
        assertThat(n.get("status").asText()).isEqualTo("pending");
    }
}
