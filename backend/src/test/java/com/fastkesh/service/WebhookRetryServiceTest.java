package com.fastkesh.service;

import com.fastkesh.entity.WebhookDelivery;
import com.fastkesh.repository.WebhookDeliveryRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.client.HttpServerErrorException;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestTemplate;

import java.time.LocalDateTime;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.within;
import static java.time.temporal.ChronoUnit.SECONDS;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.atLeastOnce;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class WebhookRetryServiceTest {

    private final WebhookDeliveryRepository repo = mock(WebhookDeliveryRepository.class);
    private final RestTemplate http = mock(RestTemplate.class);
    private WebhookRetryService service;

    @BeforeEach
    void setUp() {
        when(repo.save(any(WebhookDelivery.class))).thenAnswer(inv -> inv.getArgument(0));
        service = new WebhookRetryService(repo, http, new WebhookUrlPolicy(false));
    }

    private WebhookDelivery lastSaved() {
        ArgumentCaptor<WebhookDelivery> c = ArgumentCaptor.forClass(WebhookDelivery.class);
        verify(repo, atLeastOnce()).save(c.capture());
        return c.getValue();
    }

    @Test
    void theFirstAttemptIsMadeImmediatelyNotOnTheNextSweep() {
        when(http.postForEntity(anyString(), any(HttpEntity.class), eq(String.class)))
                .thenReturn(ResponseEntity.ok("ok"));

        service.queueWebhook("m1", "t1", "payment.succeeded", "https://93.184.216.34/hook", "{}", "sig", 1L);

        verify(http).postForEntity(eq("https://93.184.216.34/hook"), any(HttpEntity.class), eq(String.class));
        WebhookDelivery d = lastSaved();
        assertThat(d.getStatus()).isEqualTo("DELIVERED");
        assertThat(d.getResponseCode()).isEqualTo(200);
        assertThat(d.getAttempts()).isEqualTo(1);
    }

    @Test
    void failuresFollowTheDocumentedScheduleAndKeepTheRealStatusCode() {
        when(http.postForEntity(anyString(), any(HttpEntity.class), eq(String.class)))
                .thenThrow(new HttpServerErrorException(HttpStatus.BAD_GATEWAY));

        service.queueWebhook("m1", "t1", "payment.succeeded", "https://93.184.216.34/hook", "{}", "sig", 1L);
        WebhookDelivery d = lastSaved();
        assertThat(d.getStatus()).isEqualTo("RETRYING");
        assertThat(d.getResponseCode()).isEqualTo(502);
        assertThat(d.getNextRetryAt()).isCloseTo(LocalDateTime.now().plusMinutes(1), within(5, SECONDS));

        int[] expectedMinutes = {5, 15, 60};
        for (int expected : expectedMinutes) {
            when(repo.findPendingRetries(any())).thenReturn(java.util.List.of(d));
            service.processRetries();
            assertThat(d.getStatus()).isEqualTo("RETRYING");
            assertThat(d.getNextRetryAt()).isCloseTo(LocalDateTime.now().plusMinutes(expected), within(5, SECONDS));
        }

        when(repo.findPendingRetries(any())).thenReturn(java.util.List.of(d));
        service.processRetries(); // 5th attempt
        assertThat(d.getAttempts()).isEqualTo(5);
        assertThat(d.getStatus()).isEqualTo("FAILED");
    }

    @Test
    void aTimeoutIsRetriedToo() {
        when(http.postForEntity(anyString(), any(HttpEntity.class), eq(String.class)))
                .thenThrow(new ResourceAccessException("Read timed out"));

        service.queueWebhook("m1", "t1", "payment.succeeded", "https://93.184.216.34/hook", "{}", "sig", 1L);

        assertThat(lastSaved().getStatus()).isEqualTo("RETRYING");
    }

    @Test
    void anInternalTargetIsNeverCalledAndFailsWithoutRetry() {
        service.queueWebhook("m1", "t1", "payment.succeeded", "http://169.254.169.254/latest/meta-data/", "{}", "sig", 1L);

        verify(http, never()).postForEntity(anyString(), any(HttpEntity.class), eq(String.class));
        assertThat(lastSaved().getStatus()).isEqualTo("FAILED");
    }
}
