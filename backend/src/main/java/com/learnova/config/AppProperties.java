package com.learnova.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.util.List;

@ConfigurationProperties(prefix = "learnova")
public class AppProperties {

    private String frontendBaseUrl = "http://localhost:5173";
    private Cors cors = new Cors();
    private Jwt jwt = new Jwt();
    private Otp otp = new Otp();
    private Email email = new Email();
    private Ai ai = new Ai();
    private Storage storage = new Storage();
    private BootstrapAdmin bootstrapAdmin = new BootstrapAdmin();
    private Demo demo = new Demo();

    public String getFrontendBaseUrl() { return frontendBaseUrl; }
    public void setFrontendBaseUrl(String frontendBaseUrl) { this.frontendBaseUrl = frontendBaseUrl; }
    public Cors getCors() { return cors; }
    public void setCors(Cors cors) { this.cors = cors; }
    public Jwt getJwt() { return jwt; }
    public void setJwt(Jwt jwt) { this.jwt = jwt; }
    public Otp getOtp() { return otp; }
    public void setOtp(Otp otp) { this.otp = otp; }
    public Email getEmail() { return email; }
    public void setEmail(Email email) { this.email = email; }
    public Ai getAi() { return ai; }
    public void setAi(Ai ai) { this.ai = ai; }
    public Storage getStorage() { return storage; }
    public void setStorage(Storage storage) { this.storage = storage; }
    public BootstrapAdmin getBootstrapAdmin() { return bootstrapAdmin; }
    public void setBootstrapAdmin(BootstrapAdmin bootstrapAdmin) { this.bootstrapAdmin = bootstrapAdmin; }
    public Demo getDemo() { return demo; }
    public void setDemo(Demo demo) { this.demo = demo; }

    public static class Cors {
        private List<String> allowedOrigins = List.of("http://localhost:5173");
        public List<String> getAllowedOrigins() { return allowedOrigins; }
        public void setAllowedOrigins(List<String> allowedOrigins) { this.allowedOrigins = allowedOrigins; }
    }

    public static class Jwt {
        private String secret;
        private int accessExpirationMinutes = 30;
        private int refreshExpirationDays = 7;
        private boolean cookieSecure = false;
        public String getSecret() { return secret; }
        public void setSecret(String secret) { this.secret = secret; }
        public int getAccessExpirationMinutes() { return accessExpirationMinutes; }
        public void setAccessExpirationMinutes(int accessExpirationMinutes) { this.accessExpirationMinutes = accessExpirationMinutes; }
        public int getRefreshExpirationDays() { return refreshExpirationDays; }
        public void setRefreshExpirationDays(int refreshExpirationDays) { this.refreshExpirationDays = refreshExpirationDays; }
        public boolean isCookieSecure() { return cookieSecure; }
        public void setCookieSecure(boolean cookieSecure) { this.cookieSecure = cookieSecure; }
    }

    public static class Otp {
        private int emailExpirationMinutes = 10;
        private int resetExpirationMinutes = 10;
        private int maxAttempts = 5;
        private int resendCooldownSeconds = 60;
        private int maxRequestsPerHour = 6;
        public int getEmailExpirationMinutes() { return emailExpirationMinutes; }
        public void setEmailExpirationMinutes(int emailExpirationMinutes) { this.emailExpirationMinutes = emailExpirationMinutes; }
        public int getResetExpirationMinutes() { return resetExpirationMinutes; }
        public void setResetExpirationMinutes(int resetExpirationMinutes) { this.resetExpirationMinutes = resetExpirationMinutes; }
        public int getMaxAttempts() { return maxAttempts; }
        public void setMaxAttempts(int maxAttempts) { this.maxAttempts = maxAttempts; }
        public int getResendCooldownSeconds() { return resendCooldownSeconds; }
        public void setResendCooldownSeconds(int resendCooldownSeconds) { this.resendCooldownSeconds = resendCooldownSeconds; }
        public int getMaxRequestsPerHour() { return maxRequestsPerHour; }
        public void setMaxRequestsPerHour(int maxRequestsPerHour) { this.maxRequestsPerHour = maxRequestsPerHour; }
    }

    public static class Email {
        private String mode = "smtp";
        private boolean devMailboxEnabled = false;
        private String fromAddress = "no-reply@learnova.app";
        private String fromName = "Learnova";
        public String getMode() { return mode; }
        public void setMode(String mode) { this.mode = mode; }
        public boolean isDevMailboxEnabled() { return devMailboxEnabled; }
        public void setDevMailboxEnabled(boolean devMailboxEnabled) { this.devMailboxEnabled = devMailboxEnabled; }
        public String getFromAddress() { return fromAddress; }
        public void setFromAddress(String fromAddress) { this.fromAddress = fromAddress; }
        public String getFromName() { return fromName; }
        public void setFromName(String fromName) { this.fromName = fromName; }
    }

    public static class Ai {
        private String provider = "gemini";
        private String geminiApiKey = "";
        private String geminiModel = "gemini-2.0-flash";
        private int timeoutSeconds = 45;
        private int maxInputChars = 24000;
        private int requestsPerHour = 30;
        public String getProvider() { return provider; }
        public void setProvider(String provider) { this.provider = provider; }
        public String getGeminiApiKey() { return geminiApiKey; }
        public void setGeminiApiKey(String geminiApiKey) { this.geminiApiKey = geminiApiKey; }
        public String getGeminiModel() { return geminiModel; }
        public void setGeminiModel(String geminiModel) { this.geminiModel = geminiModel; }
        public int getTimeoutSeconds() { return timeoutSeconds; }
        public void setTimeoutSeconds(int timeoutSeconds) { this.timeoutSeconds = timeoutSeconds; }
        public int getMaxInputChars() { return maxInputChars; }
        public void setMaxInputChars(int maxInputChars) { this.maxInputChars = maxInputChars; }
        public int getRequestsPerHour() { return requestsPerHour; }
        public void setRequestsPerHour(int requestsPerHour) { this.requestsPerHour = requestsPerHour; }
    }

    public static class Storage {
        private String type = "local";
        private String dir = "./uploads";
        private int maxUploadSizeMb = 15;
        public String getType() { return type; }
        public void setType(String type) { this.type = type; }
        public String getDir() { return dir; }
        public void setDir(String dir) { this.dir = dir; }
        public int getMaxUploadSizeMb() { return maxUploadSizeMb; }
        public void setMaxUploadSizeMb(int maxUploadSizeMb) { this.maxUploadSizeMb = maxUploadSizeMb; }
    }

    public static class BootstrapAdmin {
        private boolean enabled = false;
        private String email = "";
        private String password = "";
        private String name = "Learnova Admin";
        public boolean isEnabled() { return enabled; }
        public void setEnabled(boolean enabled) { this.enabled = enabled; }
        public String getEmail() { return email; }
        public void setEmail(String email) { this.email = email; }
        public String getPassword() { return password; }
        public void setPassword(String password) { this.password = password; }
        public String getName() { return name; }
        public void setName(String name) { this.name = name; }
    }

    public static class Demo {
        private boolean enabled = false;
        private String studentEmail = "student.demo@learnova.app";
        private String studentPassword = "";
        private String instructorEmail = "instructor.demo@learnova.app";
        private String instructorPassword = "";
        private String adminEmail = "admin.demo@learnova.app";
        private String adminPassword = "";
        public boolean isEnabled() { return enabled; }
        public void setEnabled(boolean enabled) { this.enabled = enabled; }
        public String getStudentEmail() { return studentEmail; }
        public void setStudentEmail(String studentEmail) { this.studentEmail = studentEmail; }
        public String getStudentPassword() { return studentPassword; }
        public void setStudentPassword(String studentPassword) { this.studentPassword = studentPassword; }
        public String getInstructorEmail() { return instructorEmail; }
        public void setInstructorEmail(String instructorEmail) { this.instructorEmail = instructorEmail; }
        public String getInstructorPassword() { return instructorPassword; }
        public void setInstructorPassword(String instructorPassword) { this.instructorPassword = instructorPassword; }
        public String getAdminEmail() { return adminEmail; }
        public void setAdminEmail(String adminEmail) { this.adminEmail = adminEmail; }
        public String getAdminPassword() { return adminPassword; }
        public void setAdminPassword(String adminPassword) { this.adminPassword = adminPassword; }
    }
}
