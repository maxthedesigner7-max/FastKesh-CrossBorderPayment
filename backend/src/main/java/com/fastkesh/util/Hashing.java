package com.fastkesh.util;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;

/** Small hashing helpers. */
public final class Hashing {

    private Hashing() {}

    /** Lowercase hex SHA-256 of the given string. Used to store a JWT's fingerprint (never the token). */
    public static String sha256Hex(String input) {
        try {
            byte[] hash = MessageDigest.getInstance("SHA-256").digest(input.getBytes(StandardCharsets.UTF_8));
            StringBuilder hex = new StringBuilder(hash.length * 2);
            for (byte b : hash) {
                hex.append(Character.forDigit((b >> 4) & 0xF, 16)).append(Character.forDigit(b & 0xF, 16));
            }
            return hex.toString();
        } catch (Exception e) {
            throw new IllegalStateException("SHA-256 not available", e);
        }
    }
}
