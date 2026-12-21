package com.learnova.email;

import com.learnova.config.AppProperties;
import jakarta.mail.internet.InternetAddress;
import jakarta.mail.internet.MimeMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

@Service
@ConditionalOnProperty(name = "learnova.email.mode", havingValue = "smtp", matchIfMissing = true)
public class SmtpEmailService implements EmailService {
    private static final Logger log = LoggerFactory.getLogger(SmtpEmailService.class);
    private final JavaMailSender mailSender;
    private final AppProperties props;

    public SmtpEmailService(JavaMailSender mailSender, AppProperties props) {
        this.mailSender = mailSender;
        this.props = props;
    }

    @Override
    public void sendEmailVerificationCode(String toEmail, String fullName, String code, int expirationMinutes) {
        send(toEmail, "Verify your Learnova email address",
                EmailTemplates.verificationText(fullName, code, expirationMinutes),
                EmailTemplates.verificationHtml(fullName, code, expirationMinutes));
    }

    @Override
    public void sendPasswordResetCode(String toEmail, String fullName, String code, int expirationMinutes) {
        send(toEmail, "Reset your Learnova password",
                EmailTemplates.resetText(fullName, code, expirationMinutes),
                EmailTemplates.resetHtml(fullName, code, expirationMinutes));
    }

    @Override
    public void sendInstructorApproved(String toEmail, String fullName, String note) {
        String url = props.getFrontendBaseUrl() + "/login";
        send(toEmail, "Your Learnova instructor account is approved",
                EmailTemplates.instructorApprovedText(fullName, note, url),
                EmailTemplates.instructorApprovedHtml(fullName, note, url));
    }

    @Override
    public void sendInstructorRejected(String toEmail, String fullName, String reason) {
        send(toEmail, "Update on your Learnova instructor application",
                EmailTemplates.instructorRejectedText(fullName, reason),
                EmailTemplates.instructorRejectedHtml(fullName, reason));
    }

    private void send(String to, String subject, String textBody, String htmlBody) {
        try {
            MimeMessage msg = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(msg, true, "UTF-8");
            helper.setFrom(new InternetAddress(props.getEmail().getFromAddress(), props.getEmail().getFromName()));
            helper.setTo(to);
            helper.setSubject(subject);
            helper.setText(textBody, htmlBody);
            mailSender.send(msg);
            log.info("Sent email '{}' to {}", subject, maskEmail(to));
        } catch (Exception e) {
            log.error("Failed to send email '{}' to {}: {}", subject, maskEmail(to), e.getMessage());
            throw new IllegalStateException("Unable to send email at this time. Please check email configuration.");
        }
    }

    private String maskEmail(String email) {
        int at = email.indexOf('@');
        if (at <= 1) return "***";
        return email.charAt(0) + "***" + email.substring(at);
    }
}
