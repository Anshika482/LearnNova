package com.learnova.user;

import com.learnova.auth.AuthDtos;
import com.learnova.common.AuditService;
import com.learnova.entity.User;
import com.learnova.repository.UserRepository;
import com.learnova.security.SecurityUtils;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/users")
public class UserController {
    private final UserRepository userRepository;
    private final SecurityUtils securityUtils;
    private final AuditService auditService;

    public UserController(UserRepository userRepository, SecurityUtils securityUtils, AuditService auditService) {
        this.userRepository = userRepository;
        this.securityUtils = securityUtils;
        this.auditService = auditService;
    }

    public record UpdateProfileRequest(
            @NotBlank @Size(min = 2, max = 120) String fullName,
            @Size(max = 180) String institution,
            boolean notificationsEnabled,
            boolean emailNotificationsEnabled
    ) {}

    @PutMapping("/me")
    @Transactional
    public AuthDtos.UserDto updateProfile(@Valid @RequestBody UpdateProfileRequest req) {
        User user = securityUtils.requireCurrentUser();
        user.setFullName(req.fullName().trim().replaceAll("\\s+", " "));
        user.setInstitution(req.institution() == null || req.institution().isBlank() ? null : req.institution().trim());
        user.setNotificationsEnabled(req.notificationsEnabled());
        user.setEmailNotificationsEnabled(req.emailNotificationsEnabled());
        user = userRepository.save(user);
        auditService.log(user, "PROFILE_UPDATED", "User", user.getId(), "Updated profile preferences");
        return AuthDtos.UserDto.from(user);
    }
}
