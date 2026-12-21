package com.learnova.auth;

import com.learnova.config.AppProperties;
import com.learnova.entity.User;
import com.learnova.security.SecurityUtils;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.Duration;
import java.util.Arrays;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private static final String REFRESH_COOKIE = "learnova_refresh";

    private final AuthService authService;
    private final SecurityUtils securityUtils;
    private final AppProperties props;

    public AuthController(AuthService authService, SecurityUtils securityUtils, AppProperties props) {
        this.authService = authService;
        this.securityUtils = securityUtils;
        this.props = props;
    }

    @PostMapping("/register")
    public ResponseEntity<AuthDtos.AuthResponse> register(@Valid @RequestBody AuthDtos.RegisterRequest req,
                                                          HttpServletRequest httpReq,
                                                          HttpServletResponse httpRes) {
        AuthDtos.AuthResponse res = authService.register(req, httpReq.getHeader("User-Agent"), httpReq.getRemoteAddr());
        setRefreshCookie(httpRes, res.refreshToken());
        return ResponseEntity.status(HttpStatus.CREATED).body(res);
    }

    @PostMapping("/login")
    public ResponseEntity<AuthDtos.AuthResponse> login(@Valid @RequestBody AuthDtos.LoginRequest req,
                                                       HttpServletRequest httpReq,
                                                       HttpServletResponse httpRes) {
        AuthDtos.AuthResponse res = authService.login(req, httpReq.getHeader("User-Agent"), httpReq.getRemoteAddr());
        setRefreshCookie(httpRes, res.refreshToken());
        return ResponseEntity.ok(res);
    }

    @PostMapping("/refresh")
    public ResponseEntity<AuthDtos.AuthResponse> refresh(@RequestBody(required = false) AuthDtos.RefreshRequest req,
                                                         HttpServletRequest httpReq,
                                                         HttpServletResponse httpRes) {
        String token = extractRefreshToken(req, httpReq);
        AuthDtos.AuthResponse res = authService.refresh(token, httpReq.getHeader("User-Agent"), httpReq.getRemoteAddr());
        setRefreshCookie(httpRes, res.refreshToken());
        return ResponseEntity.ok(res);
    }

    @PostMapping("/logout")
    public ResponseEntity<Map<String, String>> logout(@RequestBody(required = false) AuthDtos.RefreshRequest req,
                                                      HttpServletRequest httpReq,
                                                      HttpServletResponse httpRes) {
        authService.logout(extractRefreshToken(req, httpReq));
        clearRefreshCookie(httpRes);
        return ResponseEntity.ok(Map.of("message", "Logged out successfully."));
    }

    @GetMapping("/me")
    public AuthDtos.UserDto me() {
        return AuthDtos.UserDto.from(securityUtils.requireCurrentUser());
    }

    @PostMapping("/email/send-code")
    public AuthDtos.OtpDispatchResponse sendEmailCode() {
        User user = securityUtils.requireCurrentUser();
        return authService.sendEmailVerificationCode(user);
    }

    @PostMapping("/email/verify")
    public AuthDtos.UserDto verifyEmail(@Valid @RequestBody AuthDtos.VerifyEmailRequest req) {
        User user = securityUtils.requireCurrentUser();
        return authService.verifyEmail(user, req.code());
    }

    @PostMapping("/email/change")
    public AuthDtos.UserDto changeEmail(@Valid @RequestBody AuthDtos.ChangeEmailRequest req) {
        User user = securityUtils.requireCurrentUser();
        return authService.changeUnverifiedOrPendingEmail(user, req.newEmail());
    }

    @PostMapping("/password/forgot")
    public Map<String, String> forgotPassword(@Valid @RequestBody AuthDtos.ForgotPasswordRequest req) {
        String msg = authService.requestPasswordReset(req.email());
        return Map.of("message", msg);
    }

    @PostMapping("/password/verify-code")
    public AuthDtos.VerifyResetCodeResponse verifyResetCode(@Valid @RequestBody AuthDtos.VerifyResetCodeRequest req) {
        return authService.verifyPasswordResetCode(req.email(), req.code());
    }

    @PostMapping("/password/reset")
    public Map<String, String> resetPassword(@Valid @RequestBody AuthDtos.ResetPasswordRequest req) {
        authService.resetPassword(req);
        return Map.of("message", "Your password has been reset successfully. Please log in.");
    }

    @PostMapping("/password/change")
    public Map<String, String> changePassword(@Valid @RequestBody AuthDtos.ChangePasswordRequest req,
                                              HttpServletResponse httpRes) {
        User user = securityUtils.requireActiveUser();
        authService.changePassword(user, req);
        clearRefreshCookie(httpRes);
        return Map.of("message", "Password updated successfully. Please log in again.");
    }

    private String extractRefreshToken(AuthDtos.RefreshRequest req, HttpServletRequest httpReq) {
        if (req != null && req.refreshToken() != null && !req.refreshToken().isBlank()) {
            return req.refreshToken();
        }
        if (httpReq.getCookies() == null) return null;
        return Arrays.stream(httpReq.getCookies())
                .filter(c -> REFRESH_COOKIE.equals(c.getName()))
                .map(Cookie::getValue)
                .findFirst()
                .orElse(null);
    }

    private void setRefreshCookie(HttpServletResponse res, String refreshToken) {
        ResponseCookie cookie = ResponseCookie.from(REFRESH_COOKIE, refreshToken)
                .httpOnly(true)
                .secure(props.getJwt().isCookieSecure())
                .sameSite("Lax")
                .path("/api/auth")
                .maxAge(Duration.ofDays(props.getJwt().getRefreshExpirationDays()))
                .build();
        res.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
    }

    private void clearRefreshCookie(HttpServletResponse res) {
        ResponseCookie cookie = ResponseCookie.from(REFRESH_COOKIE, "")
                .httpOnly(true)
                .secure(props.getJwt().isCookieSecure())
                .sameSite("Lax")
                .path("/api/auth")
                .maxAge(0)
                .build();
        res.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
    }
}
