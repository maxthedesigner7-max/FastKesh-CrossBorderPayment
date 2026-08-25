package com.fastkesh.service;

import org.springframework.stereotype.Service;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.util.Base64;

@Service
public class ApiKeyService {

    private static final String ALGORITHM = "SHA-256";
    private static final SecureRandom secureRandom = new SecureRandom();

    /**
     * Generates a new plain text API key.
     * Format: sk_{mode}_{random_payload}
     */
    public String generatePlainKey(boolean sandbox) {
        String prefix = sandbox ? "sk_test_" : "sk_live_";
        byte[] bytes = new byte[32];
        secureRandom.nextBytes(bytes);
        return prefix + Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    /**
     * Hashes an API key using SHA-256.
     */
    public String hashKey(String plainKey) {
        if (plainKey == null) return null;
        try {
            MessageDigest digest = MessageDigest.getInstance(ALGORITHM);
            byte[] hash = digest.digest(plainKey.getBytes(java.nio.charset.StandardCharsets.UTF_8));
            StringBuilder hexString = new StringBuilder();
            for (byte b : hash) {
                String hex = Integer.toHexString(0xff & b);
                if (hex.length() == 1) hexString.append('0');
                hexString.append(hex);
            }
            return hexString.toString();
        } catch (NoSuchAlgorithmException e) {
            throw new RuntimeException("Could not hash API key", e);
        }
    }

    /**
     * Extracts a safe prefix for display (e.g., sk_live_abc123).
     */
    public String getPrefix(String plainKey) {
        if (plainKey == null || plainKey.length() < 16) return plainKey;
        return plainKey.substring(0, 16) + "...";
    }
}
