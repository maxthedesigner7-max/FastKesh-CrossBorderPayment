package com.fastkesh.entity;

import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDateTime;

@Entity
@Data
@Table(name = "webhook_deliveries")
public class WebhookDelivery {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    private String merchantId;
    private String transactionId;
    private String eventType;
    private String url;
    private String signature;
    private Long timestamp;

    @Column(columnDefinition = "TEXT")
    private String payload;

    private String status; // DELIVERED, RETRYING, FAILED
    private Integer responseCode;
    private Integer attempts;
    private LocalDateTime nextRetryAt;
    private LocalDateTime createdAt = LocalDateTime.now();
}
