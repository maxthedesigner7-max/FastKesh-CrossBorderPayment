package com.fastkesh.service;

import com.fastkesh.entity.Notification;
import com.fastkesh.repository.NotificationRepository;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
public class NotificationService {

    private final NotificationRepository notificationRepo;
    private final SimpMessagingTemplate messagingTemplate;

    public NotificationService(NotificationRepository notificationRepo, SimpMessagingTemplate messagingTemplate) {
        this.notificationRepo = notificationRepo;
        this.messagingTemplate = messagingTemplate;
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
