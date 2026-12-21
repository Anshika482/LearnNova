package com.learnova.email;

import org.springframework.boot.autoconfigure.condition.ConditionalOnBean;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

/**
 * Available ONLY when learnova.email.mode=local AND learnova.email.dev-mailbox-enabled=true.
 * Strictly disabled in production.
 */
@RestController
@RequestMapping("/api/dev/mailbox")
@ConditionalOnBean(LocalDevEmailService.class)
@ConditionalOnProperty(name = "learnova.email.dev-mailbox-enabled", havingValue = "true")
public class DevMailboxController {
    private final LocalDevEmailService localEmailService;

    public DevMailboxController(LocalDevEmailService localEmailService) {
        this.localEmailService = localEmailService;
    }

    @GetMapping
    public Map<String, Object> list(@RequestParam(required = false) String email) {
        List<LocalDevEmailService.CapturedEmail> messages = localEmailService.getMessagesFor(email);
        return Map.of(
                "localDevMode", true,
                "notice", "Local development mailbox — unavailable in production.",
                "messages", messages
        );
    }
}
