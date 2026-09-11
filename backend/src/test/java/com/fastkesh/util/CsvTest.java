package com.fastkesh.util;

import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;

import static org.assertj.core.api.Assertions.assertThat;

class CsvTest {

    @Test
    void separatorsQuotesAndNewlinesAreQuoted() {
        assertThat(Csv.cell("Acme, Ltd")).isEqualTo("\"Acme, Ltd\"");
        assertThat(Csv.cell("say \"hi\"")).isEqualTo("\"say \"\"hi\"\"\"");
        assertThat(Csv.cell("line1\nline2")).isEqualTo("\"line1\nline2\"");
    }

    @Test
    void formulaLookingTextIsNeutralised() {
        // Merchant / customer text lands in these files; a spreadsheet would run it.
        assertThat(Csv.cell("=HYPERLINK(\"http://evil\")")).startsWith("\"'=HYPERLINK");
        assertThat(Csv.cell("+1-800")).isEqualTo("'+1-800");
        assertThat(Csv.cell("@SUM(A1)")).isEqualTo("'@SUM(A1)");
        assertThat(Csv.cell("-cmd")).isEqualTo("'-cmd");
    }

    @Test
    void numbersIncludingNegativesAreLeftAlone() {
        assertThat(Csv.cell(new BigDecimal("-12.500"))).isEqualTo("-12.5");
        assertThat(Csv.cell(new BigDecimal("1E+3"))).isEqualTo("1000");
        assertThat(Csv.cell("-42")).isEqualTo("-42");
    }

    @Test
    void nullsDatesAndRows() {
        assertThat(Csv.cell(null)).isEmpty();
        assertThat(Csv.cell(LocalDateTime.of(2026, 9, 11, 8, 5, 3))).isEqualTo("2026-09-11 08:05:03");

        Csv csv = new Csv().row("a", "b").row(1, null);
        assertThat(csv.toString()).isEqualTo("a,b\r\n1,\r\n");
        assertThat(csv.rows()).isEqualTo(2);
        byte[] bytes = csv.toBytes();
        assertThat(bytes[0] & 0xff).isEqualTo(0xEF); // UTF-8 BOM for Excel
        assertThat(new String(bytes, 3, bytes.length - 3, StandardCharsets.UTF_8)).isEqualTo(csv.toString());
    }
}
