package com.fastkesh.util;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.regex.Pattern;

/**
 * Minimal RFC 4180 CSV builder for downloadable statements.
 *
 * <p>Two things a naive join gets wrong: a comma / quote / newline in a value
 * (merchant names, references, metadata) breaks the row, and a value starting
 * with {@code = + - @} is executed as a formula when the file is opened in a
 * spreadsheet ("CSV injection") — merchant- and customer-supplied text ends up
 * in these files, so such cells are prefixed with a quote. Real numbers
 * (including negatives) are left alone.
 */
public final class Csv {

    private static final Pattern NUMBER = Pattern.compile("-?\\d+(\\.\\d+)?");
    private static final DateTimeFormatter TS = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");
    private static final byte[] UTF8_BOM = {(byte) 0xEF, (byte) 0xBB, (byte) 0xBF};

    private final StringBuilder sb = new StringBuilder();
    private int rows = 0;

    public Csv row(Object... cells) {
        for (int i = 0; i < cells.length; i++) {
            if (i > 0) sb.append(',');
            sb.append(cell(cells[i]));
        }
        sb.append("\r\n");
        rows++;
        return this;
    }

    /** Data rows written so far, header included. */
    public int rows() {
        return rows;
    }

    /** UTF-8 with a BOM so Excel shows ৳ and non-Latin names correctly. */
    public byte[] toBytes() {
        byte[] body = sb.toString().getBytes(StandardCharsets.UTF_8);
        byte[] out = new byte[UTF8_BOM.length + body.length];
        System.arraycopy(UTF8_BOM, 0, out, 0, UTF8_BOM.length);
        System.arraycopy(body, 0, out, UTF8_BOM.length, body.length);
        return out;
    }

    @Override
    public String toString() {
        return sb.toString();
    }

    static String cell(Object v) {
        if (v == null) return "";
        String s;
        if (v instanceof BigDecimal bd) s = bd.stripTrailingZeros().toPlainString();
        else if (v instanceof LocalDateTime t) s = t.format(TS);
        else s = v.toString();

        if (!s.isEmpty() && "=+-@\t\r".indexOf(s.charAt(0)) >= 0 && !NUMBER.matcher(s).matches()) {
            s = "'" + s;
        }
        if (s.indexOf(',') >= 0 || s.indexOf('"') >= 0 || s.indexOf('\n') >= 0 || s.indexOf('\r') >= 0) {
            s = '"' + s.replace("\"", "\"\"") + '"';
        }
        return s;
    }
}
