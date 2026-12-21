package com.learnova.auth;

import com.learnova.common.ApiException;
import com.learnova.common.AuditService;
import com.learnova.common.CryptoUtils;
import com.learnova.config.AppProperties;
import com.learnova.email.EmailService;
import com.learnova.entity.*;
import com.learnova.notification.NotificationService;
import com.learnova.repository.*;
import com.learnova.security.JwtService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.regex.Pattern;

@Service
public class AuthService {
    private static final Pattern PASSWORD_UPPER = Pattern.compile("[A-Z]");
    private static final Pattern PASSWORD_LOWER = Pattern.compile("[a-z]");
    private static final Pattern PASSWORD_DIGIT = Pattern.compile("[0-9]");
    private static final Pattern PASSWORD_SPECIAL = Pattern.compile("[^A-Za-z0-9]");

    private final UserRepository userRepository;
    private final VerificationChallengeRepository verificationRepo;
    private final PasswordResetChallengeRepository resetRepo;
    private final RefreshSessionRepository refreshRepo;
    private final InstructorApprovalRequestRepository approvalRepo;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final EmailService emailService;
    private final AuditService auditService;
    private final NotificationService notificationService;
    private final AppProperties props;

    public AuthService(UserRepository userRepository,
                       VerificationChallengeRepository verificationRepo,
                       PasswordResetChallengeRepository resetRepo,
                       RefreshSessionRepository refreshRepo,
                       InstructorApprovalRequestRepository approvalRepo,
                       PasswordEncoder passwordEncoder,
                       JwtService jwtService,
                       EmailService emailService,
                       AuditService auditService,
                       NotificationService notificationService,
                       AppProperties props) {
        this.userRepository = userRepository;
        this.verificationRepo = verificationRepo;
        this.resetRepo = resetRepo;
        this.refreshRepo = refreshRepo;
        this.approvalRepo = approvalRepo;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.emailService = emailService;
        this.auditService = auditService;
        this.notificationService = notificationService;
        this.props = props;
    }

    @Transactional
    public AuthDtos.AuthResponse register(AuthDtos.RegisterRequest req, String userAgent, String ip) {
        if (req.role() == Role.ADMIN) {
            throw ApiException.forbidden("ROLE_NOT_ALLOWED", "Admin accounts cannot be created via public registration.");
        }
        String fullName = req.fullName().trim().replaceAll("\\s+", " ");
        String email = req.email().trim().toLowerCase();
        if (fullName.length() < 2) {
            throw ApiException.badRequest("INVALID_NAME", "Please enter a valid full name.");
        }
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw ApiException.conflict("EMAIL_EXISTS", "An account with this email address already exists.");
        }
        validatePasswordPolicy(req.password(), req.confirmPassword());

        User user = new User();
        user.setFullName(fullName);
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(req.password()));
        user.setRole(req.role());
        user.setStatus(AccountStatus.PENDING_EMAIL_VERIFICATION);
        user.setInstitution(blankToNull(req.institution()));
        user.setExternalId(blankToNull(req.externalId()));
        user.setEmailVerified(false);
        user.setDemo(false);
        user = userRepository.save(user);

        auditService.log(user, "USER_REGISTERED", "User", user.getId(), "Registered as " + user.getRole());
        return issueSession(user, userAgent, ip);
    }

    @Transactional
    public AuthDtos.AuthResponse login(AuthDtos.LoginRequest req, String userAgent, String ip) {
        String email = req.email().trim().toLowerCase();
        User user = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> ApiException.unauthorized("INVALID_CREDENTIALS", "Invalid email or password."));

        if (!passwordEncoder.matches(req.password(), user.getPasswordHash())) {
            throw ApiException.unauthorized("INVALID_CREDENTIALS", "Invalid email or password.");
        }
        if (user.getStatus() == AccountStatus.DISABLED) {
            throw ApiException.forbidden("ACCOUNT_DISABLED", "This account has been disabled. Contact an administrator.");
        }
        auditService.log(user, "USER_LOGIN", "User", user.getId(), "Authenticated successfully");
        return issueSession(user, userAgent, ip);
    }

    @Transactional
    public AuthDtos.AuthResponse refresh(String rawRefreshToken, String userAgent, String ip) {
        if (rawRefreshToken == null || rawRefreshToken.isBlank()) {
            throw ApiException.unauthorized("REFRESH_MISSING", "Refresh token is required.");
        }
        String hash = CryptoUtils.sha256Hex(rawRefreshToken.trim());
        RefreshSession session = refreshRepo.findByTokenHash(hash)
                .orElseThrow(() -> ApiException.unauthorized("REFRESH_INVALID", "Session expired. Please log in again."));
        if (session.getRevokedAt() != null || session.getExpiresAt().isBefore(Instant.now())) {
            throw ApiException.unauthorized("REFRESH_EXPIRED", "Session expired. Please log in again.");
        }
        User user = session.getUser();
        if (user.getStatus() == AccountStatus.DISABLED) {
            throw ApiException.forbidden("ACCOUNT_DISABLED", "This account has been disabled.");
        }
        session.setRevokedAt(Instant.now());
        refreshRepo.save(session);
        return issueSession(user, userAgent, ip);
    }

    @Transactional
    public void logout(String rawRefreshToken) {
        if (rawRefreshToken == null || rawRefreshToken.isBlank()) return;
        String hash = CryptoUtils.sha256Hex(rawRefreshToken.trim());
        refreshRepo.findByTokenHash(hash).ifPresent(rs -> {
            if (rs.getRevokedAt() == null) {
                rs.setRevokedAt(Instant.now());
                refreshRepo.save(rs);
            }
        });
    }

    @Transactional
    public AuthDtos.OtpDispatchResponse sendEmailVerificationCode(User user) {
        VerificationPurpose purpose = user.getPendingEmail() != null && !user.getPendingEmail().isBlank()
                ? VerificationPurpose.EMAIL_CHANGE
                : VerificationPurpose.EMAIL_VERIFICATION;
        String targetEmail = purpose == VerificationPurpose.EMAIL_CHANGE
                ? user.getPendingEmail()
                : user.getEmail();

        if (purpose == VerificationPurpose.EMAIL_VERIFICATION && user.isEmailVerified()) {
            throw ApiException.badRequest("ALREADY_VERIFIED", "Your email address is already verified.");
        }

        enforceVerificationLimits(user.getId(), purpose);
        invalidatePreviousVerificationCodes(user.getId(), purpose);

        String code = CryptoUtils.generateOtp6();
        int expMinutes = props.getOtp().getEmailExpirationMinutes();

        VerificationChallenge challenge = new VerificationChallenge();
        challenge.setUser(user);
        challenge.setTargetEmail(targetEmail);
        challenge.setPurpose(purpose);
        challenge.setCodeHash(CryptoUtils.sha256Hex(code));
        challenge.setExpiresAt(Instant.now().plus(expMinutes, ChronoUnit.MINUTES));
        challenge.setMaxAttempts(props.getOtp().getMaxAttempts());
        verificationRepo.save(challenge);

        emailService.sendEmailVerificationCode(targetEmail, user.getFullName(), code, expMinutes);

        return new AuthDtos.OtpDispatchResponse(
                "A 6-digit verification code has been sent to " + targetEmail + ".",
                targetEmail,
                expMinutes,
                props.getOtp().getResendCooldownSeconds()
        );
    }

    @Transactional
    public AuthDtos.UserDto verifyEmail(User user, String code) {
        VerificationPurpose purpose = user.getPendingEmail() != null && !user.getPendingEmail().isBlank()
                ? VerificationPurpose.EMAIL_CHANGE
                : VerificationPurpose.EMAIL_VERIFICATION;

        VerificationChallenge challenge = verificationRepo
                .findTopByUserIdAndPurposeAndConsumedAtIsNullAndInvalidatedAtIsNullOrderByCreatedAtDesc(user.getId(), purpose)
                .orElseThrow(() -> ApiException.badRequest("NO_ACTIVE_CODE", "No active verification code found. Please request a new code."));

        if (challenge.getExpiresAt().isBefore(Instant.now())) {
            challenge.setInvalidatedAt(Instant.now());
            verificationRepo.save(challenge);
            throw ApiException.badRequest("CODE_EXPIRED", "This verification code has expired. Please request a new one.");
        }
        if (challenge.getAttempts() >= challenge.getMaxAttempts()) {
            challenge.setInvalidatedAt(Instant.now());
            verificationRepo.save(challenge);
            throw ApiException.tooManyRequests("Too many failed attempts. Please request a new verification code.");
        }

        String submittedHash = CryptoUtils.sha256Hex(code.trim());
        if (!CryptoUtils.constantTimeEquals(challenge.getCodeHash(), submittedHash)) {
            challenge.setAttempts(challenge.getAttempts() + 1);
            if (challenge.getAttempts() >= challenge.getMaxAttempts()) {
                challenge.setInvalidatedAt(Instant.now());
            }
            verificationRepo.save(challenge);
            int left = Math.max(0, challenge.getMaxAttempts() - challenge.getAttempts());
            throw ApiException.badRequest("INVALID_CODE", "Invalid verification code. " + left + " attempt(s) remaining.");
        }

        challenge.setConsumedAt(Instant.now());
        verificationRepo.save(challenge);

        if (purpose == VerificationPurpose.EMAIL_CHANGE) {
            if (userRepository.existsByEmailIgnoreCase(challenge.getTargetEmail())) {
                throw ApiException.conflict("EMAIL_EXISTS", "This email address is already registered to another account.");
            }
            user.setEmail(challenge.getTargetEmail());
            user.setPendingEmail(null);
            user.setEmailVerified(true);
            user.setEmailVerifiedAt(Instant.now());
            auditService.log(user, "EMAIL_CHANGED", "User", user.getId(), "Verified new email address");
        } else {
            user.setEmailVerified(true);
            user.setEmailVerifiedAt(Instant.now());
            if (user.getRole() == Role.INSTRUCTOR) {
                user.setStatus(AccountStatus.PENDING_INSTRUCTOR_APPROVAL);
                createInstructorApprovalIfMissing(user);
                notificationService.send(user, "Application Submitted",
                        "Your email is verified. An administrator will review your instructor request shortly.",
                        "INSTRUCTOR_APPROVAL", "/pending-approval");
                auditService.log(user, "EMAIL_VERIFIED_PENDING_APPROVAL", "User", user.getId(), "Instructor awaiting approval");
            } else {
                user.setStatus(AccountStatus.ACTIVE);
                notificationService.send(user, "Welcome to Learnova!",
                        "Your email is verified and your account is ready. Explore courses to begin learning.",
                        "WELCOME", "/courses");
                auditService.log(user, "EMAIL_VERIFIED", "User", user.getId(), "Student account activated");
            }
        }
        user = userRepository.save(user);
        return AuthDtos.UserDto.from(user);
    }

    @Transactional
    public AuthDtos.UserDto changeUnverifiedOrPendingEmail(User user, String rawNewEmail) {
        String newEmail = rawNewEmail.trim().toLowerCase();
        if (newEmail.equalsIgnoreCase(user.getEmail())) {
            throw ApiException.badRequest("SAME_EMAIL", "Please enter a different email address.");
        }
        if (userRepository.existsByEmailIgnoreCase(newEmail)) {
            throw ApiException.conflict("EMAIL_EXISTS", "That email address is already in use.");
        }
        if (!user.isEmailVerified()) {
            invalidatePreviousVerificationCodes(user.getId(), VerificationPurpose.EMAIL_VERIFICATION);
            user.setEmail(newEmail);
            user.setPendingEmail(null);
        } else {
            invalidatePreviousVerificationCodes(user.getId(), VerificationPurpose.EMAIL_CHANGE);
            user.setPendingEmail(newEmail);
        }
        user = userRepository.save(user);
        auditService.log(user, "EMAIL_UPDATE_REQUESTED", "User", user.getId(), "Requested email change verification");
        return AuthDtos.UserDto.from(user);
    }

    @Transactional
    public String requestPasswordReset(String rawEmail) {
        String genericMsg = "If an account exists for this email, a reset code has been sent.";
        String email = rawEmail.trim().toLowerCase();
        var optUser = userRepository.findByEmailIgnoreCase(email);
        if (optUser.isEmpty()) {
            return genericMsg;
        }
        User user = optUser.get();
        if (user.getStatus() == AccountStatus.DISABLED) {
            return genericMsg;
        }
        if (isResetRateLimited(user.getId())) {
            return genericMsg;
        }

        List<PasswordResetChallenge> active = resetRepo.findByUserIdAndConsumedAtIsNullAndInvalidatedAtIsNull(user.getId());
        Instant now = Instant.now();
        for (PasswordResetChallenge c : active) {
            c.setInvalidatedAt(now);
        }
        if (!active.isEmpty()) resetRepo.saveAll(active);

        String code = CryptoUtils.generateOtp6();
        int expMinutes = props.getOtp().getResetExpirationMinutes();

        PasswordResetChallenge ch = new PasswordResetChallenge();
        ch.setUser(user);
        ch.setCodeHash(CryptoUtils.sha256Hex(code));
        ch.setExpiresAt(now.plus(expMinutes, ChronoUnit.MINUTES));
        ch.setMaxAttempts(props.getOtp().getMaxAttempts());
        resetRepo.save(ch);

        emailService.sendPasswordResetCode(user.getEmail(), user.getFullName(), code, expMinutes);
        auditService.log(user, "PASSWORD_RESET_REQUESTED", "User", user.getId(), "Reset code dispatched");
        return genericMsg;
    }

    @Transactional
    public AuthDtos.VerifyResetCodeResponse verifyPasswordResetCode(String rawEmail, String code) {
        String email = rawEmail.trim().toLowerCase();
        User user = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> ApiException.badRequest("INVALID_CODE", "Invalid or expired reset code."));

        PasswordResetChallenge ch = resetRepo
                .findTopByUserIdAndConsumedAtIsNullAndInvalidatedAtIsNullOrderByCreatedAtDesc(user.getId())
                .orElseThrow(() -> ApiException.badRequest("INVALID_CODE", "Invalid or expired reset code."));

        if (ch.getVerifiedAt() != null || ch.getExpiresAt().isBefore(Instant.now())) {
            ch.setInvalidatedAt(Instant.now());
            resetRepo.save(ch);
            throw ApiException.badRequest("CODE_EXPIRED", "This reset code has expired. Please request a new one.");
        }
        if (ch.getAttempts() >= ch.getMaxAttempts()) {
            ch.setInvalidatedAt(Instant.now());
            resetRepo.save(ch);
            throw ApiException.tooManyRequests("Too many failed attempts. Please request a new reset code.");
        }

        if (!CryptoUtils.constantTimeEquals(ch.getCodeHash(), CryptoUtils.sha256Hex(code.trim()))) {
            ch.setAttempts(ch.getAttempts() + 1);
            if (ch.getAttempts() >= ch.getMaxAttempts()) {
                ch.setInvalidatedAt(Instant.now());
            }
            resetRepo.save(ch);
            throw ApiException.badRequest("INVALID_CODE", "Invalid reset code.");
        }

        String resetToken = CryptoUtils.generateSecureToken(32);
        ch.setVerifiedAt(Instant.now());
        ch.setResetTokenHash(CryptoUtils.sha256Hex(resetToken));
        ch.setTokenExpiresAt(Instant.now().plus(15, ChronoUnit.MINUTES));
        resetRepo.save(ch);

        return new AuthDtos.VerifyResetCodeResponse(resetToken, 15 * 60L, "Reset code verified. You may now set a new password.");
    }

    @Transactional
    public void resetPassword(AuthDtos.ResetPasswordRequest req) {
        validatePasswordPolicy(req.newPassword(), req.confirmPassword());
        String tokenHash = CryptoUtils.sha256Hex(req.resetToken().trim());
        PasswordResetChallenge ch = resetRepo
                .findByResetTokenHashAndConsumedAtIsNullAndInvalidatedAtIsNull(tokenHash)
                .orElseThrow(() -> ApiException.badRequest("INVALID_RESET_TOKEN", "Invalid or expired password reset session."));

        if (ch.getTokenExpiresAt() == null || ch.getTokenExpiresAt().isBefore(Instant.now())) {
            ch.setInvalidatedAt(Instant.now());
            resetRepo.save(ch);
            throw ApiException.badRequest("RESET_TOKEN_EXPIRED", "Password reset session expired. Please start again.");
        }

        User user = ch.getUser();
        user.setPasswordHash(passwordEncoder.encode(req.newPassword()));
        userRepository.save(user);

        ch.setConsumedAt(Instant.now());
        resetRepo.save(ch);

        // Invalidate all existing sessions after password reset
        refreshRepo.revokeAllForUser(user.getId(), Instant.now());
        auditService.log(user, "PASSWORD_RESET_COMPLETED", "User", user.getId(), "Password updated and sessions revoked");
    }

    @Transactional
    public void changePassword(User user, AuthDtos.ChangePasswordRequest req) {
        if (!passwordEncoder.matches(req.currentPassword(), user.getPasswordHash())) {
            throw ApiException.badRequest("WRONG_PASSWORD", "Current password is incorrect.");
        }
        validatePasswordPolicy(req.newPassword(), req.confirmPassword());
        user.setPasswordHash(passwordEncoder.encode(req.newPassword()));
        userRepository.save(user);
        refreshRepo.revokeAllForUser(user.getId(), Instant.now());
        auditService.log(user, "PASSWORD_CHANGED", "User", user.getId(), "Password changed by user");
    }

    public AuthDtos.AuthResponse issueSession(User user, String userAgent, String ip) {
        String accessToken = jwtService.generateAccessToken(user);
        String rawRefresh = CryptoUtils.generateSecureToken(48);

        RefreshSession rs = new RefreshSession();
        rs.setUser(user);
        rs.setTokenHash(CryptoUtils.sha256Hex(rawRefresh));
        rs.setExpiresAt(Instant.now().plus(props.getJwt().getRefreshExpirationDays(), ChronoUnit.DAYS));
        rs.setUserAgent(userAgent != null && userAgent.length() > 250 ? userAgent.substring(0, 250) : userAgent);
        rs.setIpAddress(ip);
        refreshRepo.save(rs);

        return new AuthDtos.AuthResponse(accessToken, rawRefresh, jwtService.getAccessExpirationSeconds(), AuthDtos.UserDto.from(user));
    }

    private void createInstructorApprovalIfMissing(User user) {
        if (approvalRepo.findTopByUserIdOrderByCreatedAtDesc(user.getId()).isPresent()) return;
        InstructorApprovalRequest req = new InstructorApprovalRequest();
        req.setUser(user);
        req.setStatus(ApprovalStatus.PENDING);
        req.setInstitution(user.getInstitution());
        req.setInstructorCode(user.getExternalId());
        req.setDemo(user.isDemo());
        approvalRepo.save(req);
    }

    private void enforceVerificationLimits(Long userId, VerificationPurpose purpose) {
        Instant now = Instant.now();
        var latest = verificationRepo.findTopByUserIdAndPurposeOrderByCreatedAtDesc(userId, purpose);
        if (latest.isPresent()) {
            long elapsed = Duration.between(latest.get().getCreatedAt(), now).getSeconds();
            int cooldown = props.getOtp().getResendCooldownSeconds();
            if (elapsed < cooldown) {
                throw ApiException.tooManyRequests("Please wait " + (cooldown - elapsed) + " seconds before requesting another code.");
            }
        }
        long recentCount = verificationRepo.countByUserIdAndPurposeAndCreatedAtAfter(userId, purpose, now.minus(1, ChronoUnit.HOURS));
        if (recentCount >= props.getOtp().getMaxRequestsPerHour()) {
            throw ApiException.tooManyRequests("Too many verification code requests. Please try again later.");
        }
    }

    private boolean isResetRateLimited(Long userId) {
        Instant now = Instant.now();
        var latest = resetRepo.findTopByUserIdOrderByCreatedAtDesc(userId);
        if (latest.isPresent()) {
            long elapsed = Duration.between(latest.get().getCreatedAt(), now).getSeconds();
            if (elapsed < props.getOtp().getResendCooldownSeconds()) {
                return true;
            }
        }
        return resetRepo.countByUserIdAndCreatedAtAfter(userId, now.minus(1, ChronoUnit.HOURS)) >= props.getOtp().getMaxRequestsPerHour();
    }

    private void invalidatePreviousVerificationCodes(Long userId, VerificationPurpose purpose) {
        List<VerificationChallenge> existing = verificationRepo
                .findByUserIdAndPurposeAndConsumedAtIsNullAndInvalidatedAtIsNull(userId, purpose);
        Instant now = Instant.now();
        for (VerificationChallenge c : existing) {
            c.setInvalidatedAt(now);
        }
        if (!existing.isEmpty()) verificationRepo.saveAll(existing);
    }

    public static void validatePasswordPolicy(String password, String confirmPassword) {
        if (password == null || password.length() < 8) {
            throw ApiException.badRequest("WEAK_PASSWORD", "Password must be at least 8 characters long.");
        }
        if (!PASSWORD_UPPER.matcher(password).find()
                || !PASSWORD_LOWER.matcher(password).find()
                || !PASSWORD_DIGIT.matcher(password).find()
                || !PASSWORD_SPECIAL.matcher(password).find()) {
            throw ApiException.badRequest("WEAK_PASSWORD", "Password must include uppercase, lowercase, a number, and a special character.");
        }
        if (confirmPassword == null || !password.equals(confirmPassword)) {
            throw ApiException.badRequest("PASSWORD_MISMATCH", "Passwords do not match.");
        }
    }

    private String blankToNull(String s) {
        if (s == null) return null;
        String trimmed = s.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
