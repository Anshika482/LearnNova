package com.learnova.email;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Deque;
import java.util.List;

/**
 * Explicitly enabled LOCAL DEVELOPMENT / DEMO email capture service.
 * Never active in production (enforced by ProductionConfigValidator).
 * Stores messages in an in-memory bounded buffer instead of delivering SMTP mail.
 */
@Service
@ConditionalOnProperty(name = "learnova.email.mode", havingValue = "local")
public class LocalDevEmailService implements EmailService {
    private static final Logger log = LoggerFactory.getLogger(LocalDevEmailService.class);
    private static final int MAX_MESSAGES = 50;

    public record CapturedEmail(String to, String subject, String textBody, String htmlBody, Instant sentAt) {}

    private final Deque<CapturedEmail> inbox = new ArrayDeque<>();

    @Override
    public void sendEmailVerificationCode(String toEmail, String fullName, String code, int expirationMinutes) {
        capture(toEmail, "Verify your Learnova email address",
                EmailTemplates.verificationText(fullName, code, expirationMinutes),
                EmailTemplates.verificationHtml(fullName, code, expirationMinutes));
    }

    @Override
    public void sendPasswordResetCode(String toEmail, String fullName, String code, int expirationMinutes) {
        capture(toEmail, "Reset your Learnova password",
                EmailTemplates.resetText(fullName, code, expirationMinutes),
                EmailTemplates.resetHtml(fullName, code, expirationMinutes));
    }

    @Override
    public void sendInstructorApproved(String toEmail, String fullName, String note) {
        capture(toEmail, "Your Learnova instructor account is approved",
                EmailTemplates.instructorApprovedText(fullName, note, "/login"),
                EmailTemplates.instructorApprovedHtml(fullName, note, "/login"));
    }

    @Override
    public void sendInstructorRejected(String toEmail, String fullName, String reason) {
        capture(toEmail, "Update on your Learnova instructor application",
                EmailTemplates.instructorRejectedText(fullName, reason),
                EmailTemplates.instructorRejectedHtml(fullName, reason));
    }

    private synchronized void capture(String to, String subject, String textBody, String htmlBody) {
        if (inbox.size() >= MAX_MESSAGES) {
            inbox.removeLast();
        }
        inbox.addFirst(new CapturedEmail(to.toLowerCase(), subject, textBody, htmlBody, Instant.now()));
        log.info("[LOCAL EMAIL MODE] Captured message '{}' for {} (code intentionally omitted from logs).", subject, maskEmail(to));
    }

    public synchronized List<CapturedEmail> getMessagesFor(String email) {
        if (email == null || email.isBlank()) {
            return new ArrayList<>(inbox);
        }
        String normalized = email.trim().toLowerCase();
        return inbox.stream().filter(m -> m.to().equals(normalized)).toList();
    }

    public synchronized void clear() {
        inbox.clear();
    }

    private String maskEmail(String email) {
        int at = email.indexOf('@');
        if (at <= 1) return "***";
        return email.charAt(0) + "***" + email.substring(at);
    }
}
