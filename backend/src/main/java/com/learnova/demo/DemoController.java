package com.learnova.demo;

import com.learnova.common.ApiException;
import com.learnova.config.AppProperties;
import com.learnova.entity.Role;
import com.learnova.security.SecurityUtils;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/demo")
public class DemoController {
    private final AppProperties props;
    private final DemoDataSeeder seeder;
    private final SecurityUtils securityUtils;

    public DemoController(AppProperties props, DemoDataSeeder seeder, SecurityUtils securityUtils) {
        this.props = props;
        this.seeder = seeder;
        this.securityUtils = securityUtils;
    }

    public record DemoAccountCard(String role, String title, String description, String email, String password) {}

    @GetMapping("/config")
    public Map<String, Object> config() {
        if (!props.getDemo().isEnabled()) {
            return Map.of("enabled", false, "accounts", List.of(),
                    "localDevEmail", props.getEmail().isDevMailboxEnabled());
        }
        var d = props.getDemo();
        List<DemoAccountCard> cards = List.of(
                new DemoAccountCard("STUDENT", "Student Demo",
                        "Explore courses, attempt assessments, track mastery, and access personalized practice.",
                        d.getStudentEmail(), d.getStudentPassword()),
                new DemoAccountCard("INSTRUCTOR", "Instructor Demo",
                        "Manage courses, upload documents, generate AI quizzes, and analyze student performance.",
                        d.getInstructorEmail(), d.getInstructorPassword()),
                new DemoAccountCard("ADMIN", "Admin Demo",
                        "Manage users, approve instructors, and monitor platform activity.",
                        d.getAdminEmail(), d.getAdminPassword())
        );
        return Map.of(
                "enabled", true,
                "localDevEmail", props.getEmail().isDevMailboxEnabled(),
                "aiProvider", props.getAi().getProvider(),
                "accounts", cards
        );
    }

    @PostMapping("/reset")
    public Map<String, String> reset() {
        if (!props.getDemo().isEnabled()) {
            throw ApiException.forbidden("DEMO_DISABLED", "Demo mode is disabled on this server.");
        }
        var admin = securityUtils.requireRole(Role.ADMIN);
        if (!admin.isDemo()) {
            throw ApiException.forbidden("DEMO_ADMIN_ONLY", "Demo dataset reset is only available to demo administrators.");
        }
        seeder.resetDemoData();
        return Map.of("message", "Demo dataset has been reset to its initial state.");
    }
}
