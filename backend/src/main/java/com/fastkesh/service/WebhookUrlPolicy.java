package com.fastkesh.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.net.InetAddress;
import java.net.URI;
import java.net.URISyntaxException;
import java.net.UnknownHostException;

/**
 * Where FastKesh is willing to POST a webhook.
 *
 * <p>A merchant chooses their webhook URL, and the server then makes requests to
 * it. Without a guard that is a server-side request forgery primitive: point it
 * at {@code http://169.254.169.254/} (cloud metadata), {@code localhost:8080/actuator}
 * or anything on the private network. So a target must be http(s), carry no
 * credentials, and resolve only to public addresses. The check runs when the URL
 * is saved (friendly 400) and again before every delivery (DNS can change).
 *
 * <p>{@code app.webhook.allow-private-targets=true} lifts the address check for
 * local development against a receiver on localhost.
 */
@Component
@Slf4j
public class WebhookUrlPolicy {

    private final boolean allowPrivateTargets;

    public WebhookUrlPolicy(@Value("${app.webhook.allow-private-targets:false}") boolean allowPrivateTargets) {
        this.allowPrivateTargets = allowPrivateTargets;
    }

    /**
     * @throws IllegalArgumentException with a message fit to show the merchant.
     *         A blank URL is allowed (it clears the webhook).
     */
    public void validate(String url) {
        if (url == null || url.isBlank()) return;

        URI uri;
        try {
            uri = new URI(url.trim());
        } catch (URISyntaxException e) {
            throw new IllegalArgumentException("Webhook URL is not a valid URL.");
        }
        String scheme = uri.getScheme();
        if (scheme == null || !(scheme.equalsIgnoreCase("https") || scheme.equalsIgnoreCase("http"))) {
            throw new IllegalArgumentException("Webhook URL must start with https://");
        }
        String host = uri.getHost();
        if (host == null || host.isBlank()) {
            throw new IllegalArgumentException("Webhook URL has no host name.");
        }
        if (uri.getRawUserInfo() != null) {
            throw new IllegalArgumentException("Webhook URL must not contain a username or password.");
        }
        if (allowPrivateTargets) return;

        InetAddress[] addresses;
        try {
            addresses = InetAddress.getAllByName(host);
        } catch (UnknownHostException e) {
            throw new IllegalArgumentException("Webhook host '" + host + "' does not resolve.");
        }
        for (InetAddress a : addresses) {
            if (isInternal(a)) {
                log.warn("[Webhook] refused target {} ({} is not a public address; "
                        + "set app.webhook.allow-private-targets=true for local development)", url, a.getHostAddress());
                throw new IllegalArgumentException("Webhook URL must point to a public internet address.");
            }
        }
    }

    /** Loopback, private, link-local (incl. cloud metadata), CGNAT, multicast, unspecified, IPv6 ULA. */
    static boolean isInternal(InetAddress a) {
        if (a.isAnyLocalAddress() || a.isLoopbackAddress() || a.isLinkLocalAddress()
                || a.isSiteLocalAddress() || a.isMulticastAddress()) {
            return true;
        }
        byte[] b = a.getAddress();
        if (b.length == 4) {
            int b0 = b[0] & 0xff, b1 = b[1] & 0xff;
            return b0 == 0                                  // 0.0.0.0/8
                    || (b0 == 100 && b1 >= 64 && b1 <= 127) // 100.64.0.0/10 carrier-grade NAT
                    || (b0 == 198 && (b1 == 18 || b1 == 19)); // 198.18.0.0/15 benchmarking
        }
        return (b[0] & 0xfe) == 0xfc;                       // fc00::/7 unique-local
    }
}
