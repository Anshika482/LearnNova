package com.learnova.admin;

import com.learnova.config.AppProperties;
import com.learnova.entity.AccountStatus;
import com.learnova.entity.Role;
import com.learnova.entity.User;
import com.learnova.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.time.Instant;

@Component
@Order(1)
public class BootstrapAdminRunner implements ApplicationRunner {
    private static final Logger log = LoggerFactory.getLogger(BootstrapAdminRunner.class);
    private final AppProperties props;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public BootstrapAdminRunner(AppProperties props, UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.props = props;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(ApplicationArguments args) {
        var cfg = props.getBootstrapAdmin();
        if (!cfg.isEnabled()) return;
        if (cfg.getEmail() == null || cfg.getEmail().isBlank() || cfg.getPassword() == null || cfg.getPassword().length() < 10) {
            log.warn("ADMIN_BOOTSTRAP_ENABLED is true but email/password are missing or password < 10 chars.");
            return;
        }
        String email = cfg.getEmail().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(email)) {
            return;
        }
        User admin = new User();
        admin.setFullName(cfg.getName());
        admin.setEmail(email);
        admin.setPasswordHash(passwordEncoder.encode(cfg.getPassword()));
        admin.setRole(Role.ADMIN);
        admin.setStatus(AccountStatus.ACTIVE);
        admin.setEmailVerified(true);
        admin.setEmailVerifiedAt(Instant.now());
        admin.setDemo(false);
        userRepository.save(admin);
        log.info("Bootstrapped initial administrator account.");
    }
}
