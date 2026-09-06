package com.fastkesh.crypto;

import java.math.BigDecimal;
import java.util.Optional;

/**
 * Minimal Tron interface the payout pipeline needs: broadcast a USDT (TRC20)
 * transfer from the platform hot wallet, and check whether a broadcast tx has
 * confirmed.
 *
 * Two implementations:
 *  - {@code MockTronClient}   (default) — for local / test: fabricates a tx hash
 *    and confirms it after a short delay. The whole state machine is exercised
 *    without touching a chain.
 *  - {@code TronGridClient}   ({@code app.crypto.tron.mode=live}) — real reads
 *    against TronGrid; broadcasting requires the hot key and a signer (follow-up).
 */
public interface TronClient {

    /** @return the broadcast transaction hash. Throws on any failure to submit. */
    String submitUsdtTransfer(String toAddress, BigDecimal amountUsdt);

    /** Current on-chain status of a previously submitted transfer. */
    TxStatus getStatus(String txHash);

    /**
     * USDT (TRC20) balance of the platform hot wallet, for the low-balance alert.
     * {@code Optional.empty()} when the client cannot answer (mock, or no hot
     * address / contract configured) — the caller treats that as "unknown", not zero.
     */
    default Optional<BigDecimal> hotWalletUsdtBalance() {
        return Optional.empty();
    }

    enum Confirmation { PENDING, CONFIRMED, FAILED }

    record TxStatus(Confirmation state, int confirmations, String detail) {
        public static TxStatus pending(int c) { return new TxStatus(Confirmation.PENDING, c, null); }
        public static TxStatus confirmed(int c) { return new TxStatus(Confirmation.CONFIRMED, c, null); }
        public static TxStatus failed(String why) { return new TxStatus(Confirmation.FAILED, 0, why); }
    }
}
