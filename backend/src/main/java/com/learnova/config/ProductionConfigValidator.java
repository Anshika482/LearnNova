package com.learnova.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.env.Environment;
import org.springframework.stereotype.Component;

import java.util.Arrays;

@Component
public class ProductionConfigValidator implements ApplicationRunner {
    private static final Logger log = LoggerFactory.getLogger(ProductionConfigValidator.class);
    private final AppProperties props;
    private final Environment env;

    public ProductionConfigValidator(AppProperties props, Environment env) {
        this.props = props;
        this.env = env;
    }

    @Override
    public void run(ApplicationArguments args) {
        boolean isProd = Arrays.asList(env.getActiveProfiles()).contains("prod");
        if (!isProd) {
            return;
        }
        String secret = props.getJwt().getSecret();
        if (secret == null || secret.length() < 32 || secret.contains("dev-only")) {
            throw new IllegalStateException("Production requires a strong JWT_SECRET (minimum 32 characters).");
        }
        if ("local".equalsIgnoreCase(props.getEmail().getMode()) || props.getEmail().isDevMailboxEnabled()) {
            throw new IllegalStateException("Local dev email mode and dev mailbox are strictly prohibited in production.");
        }
        if ("gemini".equalsIgnoreCase(props.getAi().getProvider()) &&
                (props.getAi().getGeminiApiKey() == null || props.getAi().getGeminiApiKey().isBlank())) {
            log.warn("GEMINI_API_KEY is not configured; Gemini quiz generation calls will fail until set.");
        }
        if (props.getDemo().isEnabled()) {
            log.warn("DEMO_MODE_ENABLED is true under prod profile. Ensure this is a dedicated isolated demo deployment.");
        }
    }
}
