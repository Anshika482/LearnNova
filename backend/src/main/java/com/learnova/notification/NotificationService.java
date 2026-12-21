package com.learnova.notification;

import com.learnova.entity.Notification;
import com.learnova.entity.User;
import com.learnova.repository.NotificationRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class NotificationService {
    private final NotificationRepository notificationRepository;

    public NotificationService(NotificationRepository notificationRepository) {
        this.notificationRepository = notificationRepository;
    }

    @Transactional
    public void send(User recipient, String title, String message, String type, String linkUrl) {
        if (recipient == null || !recipient.isNotificationsEnabled()) {
            return;
        }
        Notification n = new Notification();
        n.setRecipient(recipient);
        n.setTitle(title);
        n.setMessage(message);
        n.setType(type);
        n.setLinkUrl(linkUrl);
        n.setDemo(recipient.isDemo());
        notificationRepository.save(n);
    }

    @Transactional(readOnly = true)
    public List<Notification> listForUser(Long userId) {
        return notificationRepository.findTop50ByRecipientIdOrderByCreatedAtDesc(userId);
    }

    @Transactional(readOnly = true)
    public long unreadCount(Long userId) {
        return notificationRepository.countByRecipientIdAndReadFalse(userId);
    }

    @Transactional
    public Notification markRead(Long userId, Long notificationId) {
        Notification n = notificationRepository.findById(notificationId)
                .orElseThrow(() -> com.learnova.common.ApiException.notFound("Notification not found."));
        if (!n.getRecipient().getId().equals(userId)) {
            throw com.learnova.common.ApiException.forbidden("FORBIDDEN", "Cannot modify another user's notification.");
        }
        n.setRead(true);
        return notificationRepository.save(n);
    }

    @Transactional
    public int markAllRead(Long userId) {
        return notificationRepository.markAllRead(userId);
    }
}
