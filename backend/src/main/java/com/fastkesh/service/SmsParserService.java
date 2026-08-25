package com.fastkesh.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
@Slf4j
public class SmsParserService {

    // Regex Patterns for Bangladesh MFS
    private static final Pattern BKASH_PATTERN = Pattern.compile("You have received Tk ([0-9,.]+).*TrxID ([a-zA-Z0-9_]+)");
    private static final Pattern NAGAD_PATTERN = Pattern.compile("Cash In Amount: Tk ([0-9,.]+).*TxnID: ([a-zA-Z0-9_]+)");
    private static final Pattern ROCKET_PATTERN = Pattern.compile("Tk ([0-9,.]+) has been credited.*TxnID: ([a-zA-Z0-9_]+)");

    public ParsedSms parse(String sender, String message) {
        String cleanSender = sender.toUpperCase();
        
        if (cleanSender.contains("BKASH")) {
            return match(BKASH_PATTERN, message, "BKASH");
        } else if (cleanSender.contains("NAGAD")) {
            return match(NAGAD_PATTERN, message, "NAGAD");
        } else if (cleanSender.contains("ROCKET") || cleanSender.contains("16216")) {
            return match(ROCKET_PATTERN, message, "ROCKET");
        }
        
        return null;
    }

    private ParsedSms match(Pattern pattern, String message, String provider) {
        Matcher matcher = pattern.matcher(message.replace("\n", " ").replace("\r", " "));
        if (matcher.find()) {
            try {
                String amountStr = matcher.group(1).replace(",", "");
                String trxId = matcher.group(2);
                return new ParsedSms(new BigDecimal(amountStr), trxId, provider);
            } catch (Exception e) {
                log.error("❌ [SMS] Error parsing matched groups: {}", e.getMessage());
            }
        }
        return null;
    }

    public record ParsedSms(BigDecimal amount, String trxId, String provider) {}
}
