package com.learnova.notification;

import com.learnova.entity.Notification;
import com.learnova.entity.User;
import com.learnova.security.SecurityUtils;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {
    private final NotificationService notificationService;
    private final SecurityUtils securityUtils;

    public NotificationController(NotificationService notificationService, SecurityUtils securityUtils) {
        this.notificationService = notificationService;
        this.securityUtils = securityUtils;
    }

    public record NotificationDto(Long id, String title, String message, String type, String linkUrl, boolean read, Instant createdAt) {
        static NotificationDto from(Notification n) {
            return new NotificationDto(n.getId(), n.getTitle(), n.getMessage(), n.getType(), n.getLinkUrl(), n.isRead(), n.getCreatedAt());
        }
    }

    @GetMapping
    public Map<String, Object> list() {
        User user = securityUtils.requireCurrentUser();
        List<NotificationDto> items = notificationService.listForUser(user.getId()).stream().map(NotificationDto::from).toList();
        long unread = notificationService.unreadCount(user.getId());
        return Map.of("items", items, "unreadCount", unread);
    }

    @PatchMapping("/{id}/read")
    public NotificationDto markRead(@PathVariable Long id) {
        User user = securityUtils.requireCurrentUser();
        return NotificationDto.from(notificationService.markRead(user.getId(), id));
    }

    @PostMapping("/read-all")
    public Map<String, Object> markAllRead() {
        User user = securityUtils.requireCurrentUser();
        int updated = notificationService.markAllRead(user.getId());
        return Map.of("updated", updated);
    }
}
