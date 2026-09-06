package com.fastkesh.crypto;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Fake Tron for local / test. Fabricates a tx hash on submit and reports it
 * CONFIRMED once a few seconds have passed, so the broadcast + confirm jobs, the
 * ledger reserve/settle path and the payout webhooks can all be exercised end to
 * end without a chain or a hot wallet.
 */
@Component
@ConditionalOnProperty(name = "app.crypto.tron.mode", havingValue = "mock", matchIfMissing = true)
@Slf4j
public class MockTronClient implements TronClient {

    /** txHash -> the instant it was "broadcast". */
    private final Map<String, Instant> submitted = new ConcurrentHashMap<>();
    private final SecureRandom rng = new SecureRandom();

    /** Seconds after "broadcast" before the tx reports CONFIRMED. Set to 0 in tests. */
    @Value("${app.crypto.tron.mock-confirm-after-seconds:6}")
    private int confirmAfterSeconds;

    @Override
    public String submitUsdtTransfer(String toAddress, BigDecimal amountUsdt) {
        byte[] b = new byte[32];
        rng.nextBytes(b);
        StringBuilder sb = new StringBuilder(64);
        for (byte x : b) sb.append(String.format("%02x", x));
        String hash = sb.toString();
        submitted.put(hash, Instant.now());
        log.info("[MockTron] 'broadcast' {} USDT -> {}  tx={}", amountUsdt, toAddress, hash);
        return hash;
    }

    @Override
    public TxStatus getStatus(String txHash) {
        Instant at = submitted.get(txHash);
        if (at == null) return TxStatus.pending(0);
        long age = Instant.now().getEpochSecond() - at.getEpochSecond();
        return age >= confirmAfterSeconds ? TxStatus.confirmed(19) : TxStatus.pending((int) age);
    }
}
