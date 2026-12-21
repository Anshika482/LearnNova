package com.learnova.auth;

import com.learnova.entity.AccountStatus;
import com.learnova.entity.Role;
import com.learnova.entity.User;
import jakarta.validation.constraints.*;

import java.time.Instant;

public class AuthDtos {

    public record UserDto(
            Long id,
            String fullName,
            String email,
            String pendingEmail,
            Role role,
            AccountStatus status,
            String institution,
            String externalId,
            boolean emailVerified,
            boolean notificationsEnabled,
            boolean emailNotificationsEnabled,
            boolean demo,
            Instant createdAt
    ) {
        public static UserDto from(User u) {
            return new UserDto(
                    u.getId(), u.getFullName(), u.getEmail(), u.getPendingEmail(),
                    u.getRole(), u.getStatus(), u.getInstitution(), u.getExternalId(),
                    u.isEmailVerified(), u.isNotificationsEnabled(), u.isEmailNotificationsEnabled(),
                    u.isDemo(), u.getCreatedAt()
            );
        }
    }

    public record RegisterRequest(
            @NotBlank(message = "Full name is required.")
            @Size(min = 2, max = 120, message = "Full name must be between 2 and 120 characters.")
            String fullName,

            @NotBlank(message = "Email address is required.")
            @Email(message = "Please enter a valid email address.")
            @Size(max = 180)
            String email,

            @NotBlank(message = "Password is required.")
            @Size(min = 8, max = 100, message = "Password must be at least 8 characters.")
            String password,

            @NotBlank(message = "Please confirm your password.")
            String confirmPassword,

            @NotNull(message = "Role selection is required.")
            Role role,

            @Size(max = 180)
            String institution,

            @Size(max = 80)
            String externalId
    ) {}

    public record LoginRequest(
            @NotBlank(message = "Email address is required.")
            @Email(message = "Please enter a valid email address.")
            String email,

            @NotBlank(message = "Password is required.")
            String password
    ) {}

    public record AuthResponse(
            String accessToken,
            String refreshToken,
            long expiresInSeconds,
            UserDto user
    ) {}

    public record RefreshRequest(String refreshToken) {}

    public record VerifyEmailRequest(
            @NotBlank(message = "Verification code is required.")
            @Pattern(regexp = "\\d{6}", message = "Verification code must be 6 digits.")
            String code
    ) {}

    public record ChangeEmailRequest(
            @NotBlank(message = "New email address is required.")
            @Email(message = "Please enter a valid email address.")
            String newEmail
    ) {}

    public record ForgotPasswordRequest(
            @NotBlank(message = "Email address is required.")
            @Email(message = "Please enter a valid email address.")
            String email
    ) {}

    public record VerifyResetCodeRequest(
            @NotBlank(message = "Email address is required.")
            @Email(message = "Please enter a valid email address.")
            String email,

            @NotBlank(message = "Reset code is required.")
            @Pattern(regexp = "\\d{6}", message = "Reset code must be 6 digits.")
            String code
    ) {}

    public record VerifyResetCodeResponse(String resetToken, long expiresInSeconds, String message) {}

    public record ResetPasswordRequest(
            @NotBlank(message = "Reset token is required.")
            String resetToken,

            @NotBlank(message = "New password is required.")
            @Size(min = 8, max = 100, message = "Password must be at least 8 characters.")
            String newPassword,

            @NotBlank(message = "Please confirm your new password.")
            String confirmPassword
    ) {}

    public record ChangePasswordRequest(
            @NotBlank(message = "Current password is required.")
            String currentPassword,

            @NotBlank(message = "New password is required.")
            @Size(min = 8, max = 100, message = "Password must be at least 8 characters.")
            String newPassword,

            @NotBlank(message = "Please confirm your new password.")
            String confirmPassword
    ) {}

    public record OtpDispatchResponse(
            String message,
            String email,
            int expirationMinutes,
            int resendCooldownSeconds
    ) {}
}
