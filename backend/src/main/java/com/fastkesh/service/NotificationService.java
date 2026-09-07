package com.fastkesh.service;

import com.fastkesh.entity.Notification;
import com.fastkesh.entity.SystemUser;
import com.fastkesh.repository.NotificationRepository;
import com.fastkesh.repository.SystemUserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
public class NotificationService {

    private static final Logger log = LoggerFactory.getLogger(NotificationService.class);

    private final NotificationRepository notificationRepo;
    private final SystemUserRepository userRepo;
    private final SimpMessagingTemplate messagingTemplate;

    public NotificationService(NotificationRepository notificationRepo,
                               SystemUserRepository userRepo,
                               SimpMessagingTemplate messagingTemplate) {
        this.notificationRepo = notificationRepo;
        this.userRepo = userRepo;
        this.messagingTemplate = messagingTemplate;
    }

    /** Trim a BigDecimal for display in a notification message ("25000.000000" -> "25000"). */
    public static String amt(java.math.BigDecimal v) {
        if (v == null) return "0";
        return v.stripTrailingZeros().toPlainString();
    }

    /** Best-effort in-app notification — a failure here must never break the caller's transaction. */
    public void safeSend(String userEmail, String title, String message, Notification.NotificationType type) {
        try {
            send(userEmail, title, message, type);
        } catch (RuntimeException e) {
            log.warn("[Notification] send to {} failed: {}", userEmail, e.getMessage());
        }
    }

    /** Notify every active ADMIN / SUPER_ADMIN. */
    public void notifyAdmins(String title, String message, Notification.NotificationType type) {
        notifyRoles(List.of("ADMIN", "SUPER_ADMIN"), title, message, type);
    }

    public void notifyRoles(List<String> roles, String title, String message, Notification.NotificationType type) {
        try {
            for (SystemUser u : userRepo.findAll()) {
                if (u.isActive() && u.getRole() != null && roles.contains(u.getRole().toUpperCase())) {
                    safeSend(u.getEmail(), title, message, type);
                }
            }
        } catch (RuntimeException e) {
            log.warn("[Notification] role fan-out {} failed: {}", roles, e.getMessage());
        }
    }

    public void send(String userEmail, String title, String message, Notification.NotificationType type) {
        Notification notification = new Notification();
        notification.setUserEmail(userEmail);
        notification.setTitle(title);
        notification.setMessage(message);
        notification.setType(type);
        notificationRepo.save(notification);

        // Send real-time via WebSocket
        // Destination: /user/{email}/queue/notifications
        if (userEmail != null) {
            messagingTemplate.convertAndSendToUser(userEmail, "/queue/notifications", notification);
        }
    }

    public void broadcast(String title, String message, Notification.NotificationType type) {
        // In a real app, you'd find all users with a specific role.
        // For simplicity, we'll send to a special topic.
        Map<String, Object> payload = Map.of(
            "title", title,
            "message", message,
            "type", type.name(),
            "createdAt", java.time.LocalDateTime.now().toString()
        );
        messagingTemplate.convertAndSend("/topic/broadcast", java.util.Objects.requireNonNull(payload));
    }

    public List<Notification> getNotificationsForUser(String email) {
        return notificationRepo.findByUserEmailOrderByCreatedAtDesc(email);
    }

    public void markAsRead(@org.springframework.lang.NonNull UUID id) {
        notificationRepo.findById(id).ifPresent(n -> {
            n.setRead(true);
            notificationRepo.save(n);
        });
    }

    public long getUnreadCount(String email) {
        return notificationRepo.countByUserEmailAndIsReadFalse(email);
    }

    public void markAllAsRead(String email) {
        List<Notification> unread = notificationRepo.findByUserEmailOrderByCreatedAtDesc(email);
        unread.forEach(n -> n.setRead(true));
        notificationRepo.saveAll(unread);
    }
}
