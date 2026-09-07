package com.fastkesh.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * SmsParserService — pulls {amount, trxId} out of a Bangladesh MFS credit SMS.
 *
 * Patterns are deliberately permissive: they cover the personal / agent /
 * merchant wording variants and the "TrxID" / "TxnID" / "Txn Id" / "TxID"
 * spellings each provider uses, and tolerate comma-grouped amounts.
 */
@Service
@Slf4j
public class SmsParserService {

    // Amount that follows a "Tk" token: "Tk 1,234.56", "Tk1234", "TK 500.0"
    private static final String AMOUNT = "(?:TK|Tk|tk)\\.?\\s*([0-9][0-9,]*(?:\\.[0-9]{1,2})?)";
    // Any of the transaction-id labels, then the id (letters+digits, 6-20 chars).
    private static final String TRX = "(?:Trx\\s?ID|Txn\\s?ID|Tnx\\s?ID|TxID|TrxId|TransactionID)[:\\s#]*([A-Za-z0-9]{6,20})";

    private static final Pattern BKASH = Pattern.compile(
            "(?is)received.*?" + AMOUNT + ".*?" + TRX);
    private static final Pattern NAGAD = Pattern.compile(
            "(?is)(?:received|cash\\s?in).*?" + AMOUNT + ".*?" + TRX);
    private static final Pattern ROCKET = Pattern.compile(
            "(?is)" + AMOUNT + ".*?(?:credited|received|deposit).*?" + TRX);
    // Last resort: any "Tk <amount>" ... "<label> <id>" in the message.
    private static final Pattern GENERIC = Pattern.compile(
            "(?is)" + AMOUNT + ".*?" + TRX);

    public ParsedSms parse(String sender, String message) {
        if (sender == null || message == null) return null;
        String s = sender.toUpperCase();
        String body = message.replace('\n', ' ').replace('\r', ' ');

        if (s.contains("BKASH")) return match(BKASH, body, "BKASH");
        if (s.contains("NAGAD")) return match(NAGAD, body, "NAGAD");
        if (s.contains("ROCKET") || s.contains("16216") || s.contains("DBBL")) return match(ROCKET, body, "ROCKET");

        // Unknown sender id — try the generic pattern but only trust it if the
        // sender at least hints at a provider we support.
        return null;
    }

    private ParsedSms match(Pattern pattern, String body, String provider) {
        ParsedSms hit = tryPattern(pattern, body, provider);
        return hit != null ? hit : tryPattern(GENERIC, body, provider);
    }

    private ParsedSms tryPattern(Pattern pattern, String body, String provider) {
        Matcher m = pattern.matcher(body);
        if (!m.find()) return null;
        try {
            BigDecimal amount = new BigDecimal(m.group(1).replace(",", ""));
            String trxId = m.group(2);
            return new ParsedSms(amount, trxId, provider);
        } catch (RuntimeException e) {
            log.error("[SMS] matched but could not read groups from '{}': {}", body, e.getMessage());
            return null;
        }
    }

    public record ParsedSms(BigDecimal amount, String trxId, String provider) {}
}
