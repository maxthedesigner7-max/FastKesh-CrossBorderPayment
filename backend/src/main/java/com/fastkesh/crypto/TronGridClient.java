package com.fastkesh.crypto;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestTemplate;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/**
 * Live Tron via TronGrid.
 *
 * <p><b>Reads are done.</b> {@link #getStatus} calls
 * {@code /wallet/gettransactioninfobyid} and reports SUCCESS / REVERT /
 * still-pending with a confirmation count.
 *
 * <p><b>Broadcast is a follow-up.</b> {@link #submitUsdtTransfer} needs the
 * platform hot key ({@code TRON_HOT_KEY}) and secp256k1 signing of a Tron
 * {@code TriggerSmartContract} protobuf. That is intentionally not wired here —
 * it lands once a funded hot wallet exists (add {@code org.tron:trident} or a
 * signer and implement this one method). Until then, run with
 * {@code app.crypto.tron.mode=mock}.
 */
@Component
@ConditionalOnProperty(name = "app.crypto.tron.mode", havingValue = "live")
@Slf4j
public class TronGridClient implements TronClient {

    private final RestTemplate http;
    private final String gridUrl;
    private final int confirmationsRequired;
    private final String hotAddress;
    private final String usdtContract;

    public TronGridClient(RestTemplate http,
                          @Value("${app.crypto.tron.grid-url}") String gridUrl,
                          @Value("${app.crypto.tron.confirmations-required:19}") int confirmationsRequired,
                          @Value("${app.crypto.tron.hot-address:}") String hotAddress,
                          @Value("${app.crypto.tron.usdt-contract:}") String usdtContract) {
        this.http = http;
        this.gridUrl = gridUrl.replaceAll("/+$", "");
        this.confirmationsRequired = confirmationsRequired;
        this.hotAddress = hotAddress == null ? "" : hotAddress.trim();
        this.usdtContract = usdtContract == null ? "" : usdtContract.trim();
    }

    @Override
    public String submitUsdtTransfer(String toAddress, BigDecimal amountUsdt) {
        throw new IllegalStateException(
                "Live Tron broadcasting is not wired yet. Provision TRON_HOT_KEY + a signer "
                + "(org.tron:trident) and implement TronGridClient.submitUsdtTransfer, or run with "
                + "app.crypto.tron.mode=mock.");
    }

    @Override
    @SuppressWarnings("unchecked")
    public TxStatus getStatus(String txHash) {
        try {
            ResponseEntity<Map> info = http.postForEntity(
                    gridUrl + "/wallet/gettransactioninfobyid",
                    Map.of("value", txHash), Map.class);
            Map<String, Object> body = info.getBody();
            if (body == null || body.isEmpty() || body.get("id") == null) {
                return TxStatus.pending(0); // not indexed yet
            }

            Object receipt = body.get("receipt");
            String result = receipt instanceof Map<?, ?> r ? String.valueOf(r.get("result")) : null;
            if (result != null && !result.equals("SUCCESS") && !result.equals("null")) {
                return TxStatus.failed("on-chain result " + result);
            }

            long txBlock = ((Number) body.getOrDefault("blockNumber", 0L)).longValue();
            long head = currentBlock();
            int confs = (int) Math.max(0, head - txBlock);
            return confs >= confirmationsRequired ? TxStatus.confirmed(confs) : TxStatus.pending(confs);
        } catch (RuntimeException e) {
            log.warn("[TronGrid] getStatus({}) failed: {}", txHash, e.getMessage());
            return TxStatus.pending(0);
        }
    }

    /**
     * TRC20 USDT balance of the hot wallet via TronGrid's account endpoint
     * ({@code GET /v1/accounts/{address}} → {@code data[0].trc20}). USDT has 6
     * decimals. Returns empty when the hot address / contract is unset or the
     * call fails — the caller reports "unknown", not a spurious zero.
     */
    @Override
    @SuppressWarnings("unchecked")
    public Optional<BigDecimal> hotWalletUsdtBalance() {
        if (hotAddress.isBlank() || usdtContract.isBlank()) return Optional.empty();
        try {
            ResponseEntity<Map> resp = http.getForEntity(gridUrl + "/v1/accounts/" + hotAddress, Map.class);
            Map<String, Object> body = resp.getBody();
            Object data = body == null ? null : body.get("data");
            if (!(data instanceof List<?> rows) || rows.isEmpty() || !(rows.get(0) instanceof Map<?, ?> acct)) {
                return Optional.empty();
            }
            Object trc20 = acct.get("trc20");
            if (!(trc20 instanceof List<?> balances)) return Optional.of(BigDecimal.ZERO);
            for (Object entry : balances) {
                if (entry instanceof Map<?, ?> m) {
                    Object raw = m.get(usdtContract);
                    if (raw != null) {
                        return Optional.of(new BigDecimal(String.valueOf(raw)).movePointLeft(6));
                    }
                }
            }
            return Optional.of(BigDecimal.ZERO); // account exists, holds no USDT
        } catch (RuntimeException e) {
            log.warn("[TronGrid] hotWalletUsdtBalance() failed: {}", e.getMessage());
            return Optional.empty();
        }
    }

    @SuppressWarnings("unchecked")
    private long currentBlock() {
        ResponseEntity<Map> b = http.postForEntity(gridUrl + "/wallet/getnowblock", Map.of(), Map.class);
        Map<String, Object> body = b.getBody();
        if (body == null) return 0L;
        Object hdr = body.get("block_header");
        Object raw = hdr instanceof Map<?, ?> h ? h.get("raw_data") : null;
        Object num = raw instanceof Map<?, ?> r ? r.get("number") : null;
        return num instanceof Number n ? n.longValue() : 0L;
    }
}
