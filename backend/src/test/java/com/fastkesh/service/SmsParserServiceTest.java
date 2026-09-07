package com.fastkesh.service;

import org.junit.jupiter.api.Test;

import java.math.BigDecimal;

import static org.assertj.core.api.Assertions.assertThat;

class SmsParserServiceTest {

    private final SmsParserService parser = new SmsParserService();

    @Test
    void parsesStandardBkashPersonalCredit() {
        var r = parser.parse("bKash",
                "You have received Tk 500.00 from 01712345678. Ref 123. Fee Tk 0.00. "
                        + "Balance Tk 1,234.56. TrxID ABC123DEF4 at 01/01/2026 12:00");
        assertThat(r).isNotNull();
        assertThat(r.provider()).isEqualTo("BKASH");
        assertThat(r.amount()).isEqualByComparingTo("500.00");
        assertThat(r.trxId()).isEqualTo("ABC123DEF4");
    }

    @Test
    void parsesBkashMerchantPaymentWording() {
        var r = parser.parse("bKash",
                "You have received payment of Tk 2,500 from 01812345678. TrxId 9XY8ZW7QLM. Balance Tk 9,000.00");
        assertThat(r).isNotNull();
        assertThat(r.amount()).isEqualByComparingTo("2500");
        assertThat(r.trxId()).isEqualTo("9XY8ZW7QLM");
    }

    @Test
    void parsesNagadCashIn() {
        var r = parser.parse("NAGAD",
                "Cash In Amount: Tk 1,000.00 Sender: 01911223344 TxnID: NGD00112233 Balance: Tk 4,321.00");
        assertThat(r).isNotNull();
        assertThat(r.provider()).isEqualTo("NAGAD");
        assertThat(r.amount()).isEqualByComparingTo("1000.00");
        assertThat(r.trxId()).isEqualTo("NGD00112233");
    }

    @Test
    void parsesNagadMoneyReceivedWording() {
        var r = parser.parse("Nagad",
                "Money Received. Amount: Tk 750.50 Sender: 017... Txn ID: NG7A8B9C0D at 02:15 PM");
        assertThat(r).isNotNull();
        assertThat(r.amount()).isEqualByComparingTo("750.50");
        assertThat(r.trxId()).isEqualTo("NG7A8B9C0D");
    }

    @Test
    void parsesRocketCredit() {
        var r = parser.parse("16216",
                "Tk 300.00 has been credited to your A/C. TxnID: RKT55667788. Balance Tk 800.00");
        assertThat(r).isNotNull();
        assertThat(r.provider()).isEqualTo("ROCKET");
        assertThat(r.amount()).isEqualByComparingTo("300.00");
        assertThat(r.trxId()).isEqualTo("RKT55667788");
    }

    @Test
    void toleratesNewlinesAndExtraSpacing() {
        var r = parser.parse("bKash",
                "You have received\nTk 1,234.37 from 0171...\n\nTrxID  AA11BB22CC  at 10:00");
        assertThat(r).isNotNull();
        assertThat(r.amount()).isEqualByComparingTo("1234.37");
        assertThat(r.trxId()).isEqualTo("AA11BB22CC");
    }

    @Test
    void returnsNullForUnrelatedSms() {
        assertThat(parser.parse("bKash", "Your OTP is 123456. Do not share it with anyone.")).isNull();
        assertThat(parser.parse("PROMO", "Recharge Tk 100 and get 2GB free! Code PROMO2026")).isNull();
    }

    @Test
    void returnsNullForNullInput() {
        assertThat(parser.parse(null, "x")).isNull();
        assertThat(parser.parse("bKash", null)).isNull();
    }

    @Test
    void amountIsNumeric() {
        var r = parser.parse("NAGAD", "Cash In Amount: Tk 12,000.00 TxnID: NGD99887766");
        assertThat(r.amount()).isInstanceOf(BigDecimal.class).isEqualByComparingTo("12000");
    }
}
