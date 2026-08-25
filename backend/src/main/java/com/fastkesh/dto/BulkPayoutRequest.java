package com.fastkesh.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import java.util.List;

public record BulkPayoutRequest(
    @NotEmpty(message = "payouts list cannot be empty")
    @Valid
    List<PayoutItem> payouts
) {
    public record PayoutItem(
        @NotBlank(message = "externalId is required")
        String externalId,

        @NotNull(message = "amount is required")
        @DecimalMin(value = "0.01", message = "amount must be at least 0.01")
        BigDecimal amount,

        @NotBlank(message = "currency is required")
        String currency,

        @NotBlank(message = "bankName is required")
        String bankName,

        @NotBlank(message = "accountNumber is required")
        String accountNumber,

        @NotBlank(message = "accountName is required")
        String accountName
    ) {}
}
