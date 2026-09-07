package com.fastkesh.controller;

import com.fastkesh.dto.response.CountResponse;
import com.fastkesh.entity.Notification;
import com.fastkesh.service.NotificationService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/notifications")
@RequiredArgsConstructor
public class NotificationController {

    private final NotificationService notificationService;

    private static String currentUserEmail() {
        return SecurityContextHolder.getContext().getAuthentication().getName();
    }

    @GetMapping
    public List<Notification> getNotifications() {
        return notificationService.getNotificationsForUser(currentUserEmail());
    }

    @GetMapping("/unread-count")
    public CountResponse getUnreadCount() {
        return new CountResponse(notificationService.getUnreadCount(currentUserEmail()));
    }

    @PostMapping("/{id}/read")
    public ResponseEntity<Void> markAsRead(@PathVariable UUID id) {
        notificationService.markAsRead(id);
        return ResponseEntity.ok().build();
    }

    @PostMapping("/read-all")
    public ResponseEntity<Void> markAllAsRead() {
        notificationService.markAllAsRead(currentUserEmail());
        return ResponseEntity.ok().build();
    }
}
