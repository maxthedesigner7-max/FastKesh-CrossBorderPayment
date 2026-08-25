package com.fastkesh.controller.publicapi;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

/**
 * PaymentPageController — Serves the customer payment page HTML.
 *
 * Routes /pay/{token} → static HTML file at /pay/index.html.
 * The page JS reads the token from window.location.pathname and
 * fetches transaction details from /api/pay/{token}.
 */
@Controller
public class PaymentPageController {

    @GetMapping("/pay/{token:[a-zA-Z0-9-]+}")
    public String paymentPage(@PathVariable String token) {
        // Forward to the static HTML — Spring Boot serves /static/pay/index.html
        return "forward:/pay/index.html";
    }
}
