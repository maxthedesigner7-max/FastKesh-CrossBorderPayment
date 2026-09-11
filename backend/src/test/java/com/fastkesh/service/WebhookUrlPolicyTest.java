package com.fastkesh.service;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** Webhook delivery must not be usable to reach the server's own network. */
class WebhookUrlPolicyTest {

    private final WebhookUrlPolicy strict = new WebhookUrlPolicy(false);

    @ParameterizedTest
    @ValueSource(strings = {
            "http://127.0.0.1/hook",
            "http://localhost:8080/actuator/metrics",
            "http://169.254.169.254/latest/meta-data/",   // cloud metadata
            "http://10.0.0.5/hook",
            "http://172.16.3.4/hook",
            "http://192.168.1.10/hook",
            "http://100.64.0.1/hook",                     // carrier-grade NAT
            "http://0.0.0.0/hook",
            "http://[::1]/hook",
            "http://[fc00::1]/hook",
            "http://[fe80::1]/hook",
    })
    void internalTargetsAreRefused(String url) {
        assertThatThrownBy(() -> strict.validate(url))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("public internet address");
    }

    @ParameterizedTest
    @ValueSource(strings = {"ftp://example.com/hook", "file:///etc/passwd", "gopher://x/", "not a url", "https:///nohost"})
    void nonHttpOrMalformedUrlsAreRefused(String url) {
        assertThatThrownBy(() -> strict.validate(url)).isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void credentialsInTheUrlAreRefused() {
        assertThatThrownBy(() -> strict.validate("https://user:pass@93.184.216.34/hook"))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("username or password");
    }

    @Test
    void aPublicAddressIsAllowed() {
        assertThatCode(() -> strict.validate("https://93.184.216.34/webhooks/fastkesh")).doesNotThrowAnyException();
    }

    @Test
    void blankClearsTheWebhookAndIsAllowed() {
        assertThatCode(() -> strict.validate(null)).doesNotThrowAnyException();
        assertThatCode(() -> strict.validate("  ")).doesNotThrowAnyException();
    }

    @Test
    void localDevelopmentCanOptIntoPrivateTargets() {
        assertThatCode(() -> new WebhookUrlPolicy(true).validate("http://localhost:3000/hook"))
                .doesNotThrowAnyException();
    }
}
