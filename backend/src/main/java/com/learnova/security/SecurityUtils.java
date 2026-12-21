package com.learnova.security;

import com.learnova.common.ApiException;
import com.learnova.entity.AccountStatus;
import com.learnova.entity.Role;
import com.learnova.entity.User;
import com.learnova.repository.UserRepository;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

@Component
public class SecurityUtils {
    private final UserRepository userRepository;

    public SecurityUtils(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    public UserPrincipal currentPrincipalOrNull() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !(auth.getPrincipal() instanceof UserPrincipal principal)) {
            return null;
        }
        return principal;
    }

    public UserPrincipal requirePrincipal() {
        UserPrincipal principal = currentPrincipalOrNull();
        if (principal == null) {
            throw ApiException.unauthorized("UNAUTHORIZED", "Authentication required.");
        }
        return principal;
    }

    public User requireCurrentUser() {
        UserPrincipal principal = requirePrincipal();
        return userRepository.findById(principal.getId())
                .orElseThrow(() -> ApiException.unauthorized("UNAUTHORIZED", "User account no longer exists."));
    }

    public User requireActiveUser() {
        User user = requireCurrentUser();
        if (!user.isEmailVerified()) {
            throw ApiException.forbidden("EMAIL_NOT_VERIFIED", "Please verify your email address before continuing.");
        }
        if (user.getStatus() == AccountStatus.PENDING_INSTRUCTOR_APPROVAL) {
            throw ApiException.forbidden("INSTRUCTOR_APPROVAL_PENDING", "Your instructor account is awaiting admin approval.");
        }
        if (user.getStatus() == AccountStatus.REJECTED) {
            throw ApiException.forbidden("ACCOUNT_REJECTED", "Your instructor application was rejected.");
        }
        if (user.getStatus() != AccountStatus.ACTIVE) {
            throw ApiException.forbidden("ACCOUNT_INACTIVE", "Your account is not active.");
        }
        return user;
    }

    public User requireRole(Role role) {
        User user = requireActiveUser();
        if (user.getRole() != role) {
            throw ApiException.forbidden("FORBIDDEN", "You do not have permission to access this resource.");
        }
        return user;
    }
}
