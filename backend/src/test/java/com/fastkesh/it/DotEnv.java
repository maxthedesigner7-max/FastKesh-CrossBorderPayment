package com.fastkesh.it;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.HashMap;
import java.util.Map;

/**
 * Minimal .env reader for the integration tests. {@code mvn test} does not source
 * the repo {@code .env}, so the IT reads it directly (repo-root {@code .env}, or
 * {@code ../.env} when surefire runs from {@code backend/}). Process environment
 * variables still win over the file.
 *
 * <p>Values are dev-only local credentials; nothing here is logged.
 */
final class DotEnv {

    private static Map<String, String> cache;

    private DotEnv() {}

    static synchronized Map<String, String> values() {
        if (cache != null) return cache;
        Map<String, String> m = new HashMap<>();
        for (Path p : new Path[]{Path.of(".env"), Path.of("../.env"), Path.of("../../.env")}) {
            if (Files.isRegularFile(p)) {
                try {
                    for (String line : Files.readAllLines(p)) {
                        String s = line.trim();
                        if (s.isEmpty() || s.startsWith("#")) continue;
                        int eq = s.indexOf('=');
                        if (eq <= 0) continue;
                        m.put(s.substring(0, eq).trim(), s.substring(eq + 1).trim());
                    }
                    break;
                } catch (IOException ignored) {
                    // fall through — treated as "no .env"
                }
            }
        }
        cache = m;
        return m;
    }

    /** Process env first, then the .env file, then {@code null}. */
    static String get(String key) {
        String env = System.getenv(key);
        if (env != null && !env.isBlank()) return env;
        String v = values().get(key);
        return (v != null && !v.isBlank()) ? v : null;
    }

    static String getOr(String key, String fallback) {
        String v = get(key);
        return v != null ? v : fallback;
    }
}
