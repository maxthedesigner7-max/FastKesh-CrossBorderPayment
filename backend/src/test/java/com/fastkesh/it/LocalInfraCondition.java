package com.fastkesh.it;

import org.junit.jupiter.api.extension.ConditionEvaluationResult;
import org.junit.jupiter.api.extension.ExecutionCondition;
import org.junit.jupiter.api.extension.ExtensionContext;

import java.net.InetSocketAddress;
import java.net.Socket;

/**
 * Skips the pipeline integration test (rather than failing the build) when the
 * local stack it needs isn't there: DB credentials resolvable, and Postgres +
 * Redis reachable on localhost. On a dev machine with the stack up it runs; in a
 * bare CI/checkout it is reported as skipped with the reason.
 */
public class LocalInfraCondition implements ExecutionCondition {

    private static final ConditionEvaluationResult ENABLED =
            ConditionEvaluationResult.enabled("local Postgres + Redis reachable");

    @Override
    public ConditionEvaluationResult evaluateExecutionCondition(ExtensionContext context) {
        if (DotEnv.get("DB_USERNAME") == null || DotEnv.get("DB_PASSWORD") == null) {
            return ConditionEvaluationResult.disabled(
                    "integration test skipped: DB_USERNAME / DB_PASSWORD not set and no .env found");
        }
        String pgHost = DotEnv.getOr("IT_DB_HOST", "localhost");
        int pgPort = Integer.parseInt(DotEnv.getOr("IT_DB_PORT", "5432"));
        int redisPort = Integer.parseInt(DotEnv.getOr("IT_REDIS_PORT", "6379"));

        if (!canConnect(pgHost, pgPort)) {
            return ConditionEvaluationResult.disabled(
                    "integration test skipped: Postgres not reachable on " + pgHost + ":" + pgPort);
        }
        if (!canConnect(pgHost, redisPort)) {
            return ConditionEvaluationResult.disabled(
                    "integration test skipped: Redis not reachable on " + pgHost + ":" + redisPort);
        }
        return ENABLED;
    }

    private static boolean canConnect(String host, int port) {
        try (Socket s = new Socket()) {
            s.connect(new InetSocketAddress(host, port), 1000);
            return true;
        } catch (Exception e) {
            return false;
        }
    }
}
