-- V38: revoke the credentials earlier migrations published in the source tree.
--
-- V2, V6, V7, V8 and V9 set admin@, merchant@ and agent@fastkesh.com to the
-- password "admin123" — the bcrypt hashes below are in the repository for
-- anyone to read, and V14 gave the test merchant the API key
-- sk_test_bangladesh_12345 in plaintext. Those migrations can't be edited
-- (Flyway checksums), so this one neutralises what they left behind:
--
--   * every account still on one of those exact hashes gets an unusable hash,
--     must set a new password, and loses its open sessions. With the `seed`
--     profile (the default), DataInitializer then issues a one-time temporary
--     password on the next boot and prints it to the backend log; otherwise a
--     SUPER_ADMIN resets the account from Team & Roles.
--   * the published test API key stops authenticating.
--
-- Accounts whose password was changed since are untouched (their hash differs).

UPDATE system_users
   SET password_hash = '{revoked}published-default-credential',
       must_change_password = TRUE,
       updated_at = NOW()
 WHERE password_hash IN (
        '$2a$10$8.UnVuG9HHgffUDAlk8qfOuVGkqRzgVymGe07xd00DMxs.7uKCQqO',
        '$2a$10$wI5f6Q8i3G0Zz.Tj/q9Vme0Tf1vW1nE6j6Z2Y1h/t6y1l1j1u1j1u',
        '$2a$10$Y50UaEVPxy9uK8/b.H.2/e3fHlA.eNqZ.pYV8X6j1u6L3M7N6q3C.',
        '$2a$10$bS/QNmKzAveMoAxWmr5BkOtRecNVfxvPidTCOmZ06456e9g4DheYW');

UPDATE user_sessions
   SET is_revoked = TRUE
 WHERE is_revoked = FALSE
   AND lower(user_email) IN (SELECT lower(email) FROM system_users
                              WHERE password_hash = '{revoked}published-default-credential');

-- sha256('sk_test_bangladesh_12345'), the V14 test merchant's published key.
UPDATE merchant_profiles
   SET api_key_hash = NULL,
       api_key_prefix = NULL
 WHERE api_key_hash = 'f66366b35ef6623252b3fbcbe60d2b514960d99acf3342c5eeca6fc6869f1342';
