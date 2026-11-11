package com.fastkesh.it;

import org.flywaydb.core.Flyway;
import org.flywaydb.core.api.output.MigrateResult;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.ResultSet;
import java.sql.Statement;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * The real Flyway chain on an empty database — what a fresh install runs (the
 * pipeline ITs build their schema from the entities instead). Pins that the chain
 * applies at all, and what V38 / V39 leave behind:
 * <ul>
 *   <li>no account holds a password hash published by V2–V9 ("admin123"), and the
 *       seed accounts must set a new password;</li>
 *   <li>V14's published test API key authenticates nothing;</li>
 *   <li>externalId is unique per merchant, not platform-wide.</li>
 * </ul>
 */
@ExtendWith(LocalInfraCondition.class)
class MigrationChainIT {

    private static final String DB = "atomicswap_migrations_it";

    private static final String PUBLISHED_HASHES = "'$2a$10$8.UnVuG9HHgffUDAlk8qfOuVGkqRzgVymGe07xd00DMxs.7uKCQqO',"
            + "'$2a$10$wI5f6Q8i3G0Zz.Tj/q9Vme0Tf1vW1nE6j6Z2Y1h/t6y1l1j1u1j1u',"
            + "'$2a$10$Y50UaEVPxy9uK8/b.H.2/e3fHlA.eNqZ.pYV8X6j1u6L3M7N6q3C.',"
            + "'$2a$10$bS/QNmKzAveMoAxWmr5BkOtRecNVfxvPidTCOmZ06456e9g4DheYW'";

    @Test
    void theChainAppliesToAnEmptyDatabaseAndLeavesNoPublishedCredentials() throws Exception {
        String host = DotEnv.getOr("IT_DB_HOST", "localhost");
        String port = DotEnv.getOr("IT_DB_PORT", "5432");
        String user = DotEnv.get("DB_USERNAME");
        String pass = DotEnv.get("DB_PASSWORD");
        try (Connection admin = DriverManager.getConnection("jdbc:postgresql://" + host + ":" + port + "/postgres", user, pass);
             Statement st = admin.createStatement()) {
            st.execute("DROP DATABASE IF EXISTS " + DB + " WITH (FORCE)");
            st.execute("CREATE DATABASE " + DB);
        }
        String url = "jdbc:postgresql://" + host + ":" + port + "/" + DB;

        // Same settings as application.yml.
        MigrateResult result = Flyway.configure()
                .dataSource(url, user, pass)
                .locations("classpath:db/migration")
                .baselineOnMigrate(true)
                .outOfOrder(true)
                .load()
                .migrate();
        assertThat(result.success).isTrue();

        try (Connection c = DriverManager.getConnection(url, user, pass)) {
            assertThat(count(c, "SELECT count(*) FROM system_users WHERE password_hash IN (" + PUBLISHED_HASHES + ")"))
                    .isZero();
            assertThat(count(c, "SELECT count(*) FROM system_users WHERE email IN "
                    + "('admin@fastkesh.com', 'merchant@fastkesh.com', 'agent@fastkesh.com') AND must_change_password"))
                    .isEqualTo(3);
            assertThat(count(c, "SELECT count(*) FROM merchant_profiles "
                    + "WHERE api_key_hash = 'f66366b35ef6623252b3fbcbe60d2b514960d99acf3342c5eeca6fc6869f1342'"))
                    .isZero();

            assertThat(count(c, """
                    SELECT count(*) FROM pg_constraint
                     WHERE conrelid = 'transactions'::regclass AND contype = 'u'
                       AND conkey = ARRAY[(SELECT attnum FROM pg_attribute
                                            WHERE attrelid = 'transactions'::regclass AND attname = 'external_id')]
                    """)).as("no platform-wide unique externalId").isZero();
            assertThat(count(c, "SELECT count(*) FROM pg_indexes WHERE tablename = 'transactions' "
                    + "AND indexname = 'ux_transactions_merchant_external' AND indexdef LIKE '%UNIQUE%'"))
                    .isEqualTo(1);
        }
    }

    private static long count(Connection c, String sql) throws Exception {
        try (Statement st = c.createStatement(); ResultSet rs = st.executeQuery(sql)) {
            rs.next();
            return rs.getLong(1);
        }
    }
}
