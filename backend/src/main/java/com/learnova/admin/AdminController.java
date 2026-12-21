package com.learnova.admin;

import com.learnova.auth.AuthDtos;
import com.learnova.common.ApiException;
import com.learnova.common.AuditService;
import com.learnova.common.PageResponse;
import com.learnova.email.EmailService;
import com.learnova.entity.*;
import com.learnova.notification.NotificationService;
import com.learnova.repository.*;
import com.learnova.security.SecurityUtils;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Size;
import org.springframework.data.domain.PageRequest;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
@Transactional(readOnly = true)
public class AdminController {
    private final UserRepository userRepository;
    private final InstructorApprovalRequestRepository approvalRepo;
    private final CourseRepository courseRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final StudyMaterialRepository materialRepository;
    private final AssessmentRepository assessmentRepository;
    private final AssessmentAttemptRepository attemptRepository;
    private final AuditLogRepository auditLogRepository;
    private final PlatformSettingRepository settingRepository;
    private final EmailService emailService;
    private final NotificationService notificationService;
    private final AuditService auditService;
    private final SecurityUtils securityUtils;

    public AdminController(UserRepository userRepository,
                           InstructorApprovalRequestRepository approvalRepo,
                           CourseRepository courseRepository,
                           EnrollmentRepository enrollmentRepository,
                           StudyMaterialRepository materialRepository,
                           AssessmentRepository assessmentRepository,
                           AssessmentAttemptRepository attemptRepository,
                           AuditLogRepository auditLogRepository,
                           PlatformSettingRepository settingRepository,
                           EmailService emailService,
                           NotificationService notificationService,
                           AuditService auditService,
                           SecurityUtils securityUtils) {
        this.userRepository = userRepository;
        this.approvalRepo = approvalRepo;
        this.courseRepository = courseRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.materialRepository = materialRepository;
        this.assessmentRepository = assessmentRepository;
        this.attemptRepository = attemptRepository;
        this.auditLogRepository = auditLogRepository;
        this.settingRepository = settingRepository;
        this.emailService = emailService;
        this.notificationService = notificationService;
        this.auditService = auditService;
        this.securityUtils = securityUtils;
    }

    public record ApprovalRequestDto(
            Long id, Long userId, String fullName, String email, String institution,
            String instructorCode, ApprovalStatus status, String reviewNote,
            String reviewedByName, Instant reviewedAt, Instant createdAt
    ) {
        static ApprovalRequestDto from(InstructorApprovalRequest r) {
            return new ApprovalRequestDto(
                    r.getId(), r.getUser().getId(), r.getUser().getFullName(), r.getUser().getEmail(),
                    r.getInstitution(), r.getInstructorCode(), r.getStatus(), r.getReviewNote(),
                    r.getReviewedBy() != null ? r.getReviewedBy().getFullName() : null,
                    r.getReviewedAt(), r.getCreatedAt()
            );
        }
    }

    public record ReviewNoteRequest(@Size(max = 450) String note) {}
    public record StatusUpdateRequest(AccountStatus status) {}
    public record SettingDto(String key, String value, String description, Instant updatedAt) {}
    public record UpdateSettingRequest(@Size(max = 450) String value) {}

    @GetMapping("/stats")
    public Map<String, Object> stats() {
        User admin = securityUtils.requireRole(Role.ADMIN);
        boolean demo = admin.isDemo();
        long students = userRepository.countByRoleAndDemo(Role.STUDENT, demo);
        long instructors = userRepository.countByRoleAndDemo(Role.INSTRUCTOR, demo);
        long pendingApprovals = approvalRepo.countByDemoAndStatus(demo, ApprovalStatus.PENDING);
        long totalCourses = courseRepository.countByDemo(demo);
        long publishedCourses = courseRepository.countByDemoAndStatus(demo, CourseStatus.PUBLISHED);
        long totalEnrollments = enrollmentRepository.countByDemo(demo);
        long totalMaterials = materialRepository.countByDemo(demo);
        long totalAssessments = assessmentRepository.countByDemo(demo);
        long totalAttempts = attemptRepository.countByDemo(demo);
        List<AuditLog> recentActivity = auditLogRepository.findTop20ByDemoOrderByCreatedAtDesc(demo);

        return Map.ofEntries(
                Map.entry("students", students),
                Map.entry("instructors", instructors),
                Map.entry("pendingApprovals", pendingApprovals),
                Map.entry("totalCourses", totalCourses),
                Map.entry("publishedCourses", publishedCourses),
                Map.entry("totalEnrollments", totalEnrollments),
                Map.entry("totalMaterials", totalMaterials),
                Map.entry("totalAssessments", totalAssessments),
                Map.entry("totalAttempts", totalAttempts),
                Map.entry("recentActivity", recentActivity)
        );
    }

    @GetMapping("/instructor-requests")
    public List<ApprovalRequestDto> listInstructorRequests(@RequestParam(required = false) ApprovalStatus status) {
        User admin = securityUtils.requireRole(Role.ADMIN);
        List<InstructorApprovalRequest> list = status != null
                ? approvalRepo.findByDemoAndStatusOrderByCreatedAtDesc(admin.isDemo(), status)
                : approvalRepo.findByDemoOrderByCreatedAtDesc(admin.isDemo());
        return list.stream().map(ApprovalRequestDto::from).toList();
    }

    @PostMapping("/instructor-requests/{id}/approve")
    @Transactional
    public ApprovalRequestDto approve(@PathVariable Long id, @Valid @RequestBody(required = false) ReviewNoteRequest req) {
        User admin = securityUtils.requireRole(Role.ADMIN);
        InstructorApprovalRequest r = approvalRepo.findById(id)
                .orElseThrow(() -> ApiException.notFound("Instructor approval request not found."));
        if (r.isDemo() != admin.isDemo()) {
            throw ApiException.forbidden("DEMO_ISOLATION", "Demo and non-demo records are isolated.");
        }
        String note = req != null ? req.note() : null;
        r.setStatus(ApprovalStatus.APPROVED);
        r.setReviewNote(note);
        r.setReviewedBy(admin);
        r.setReviewedAt(Instant.now());
        approvalRepo.save(r);

        User instructor = r.getUser();
        instructor.setStatus(AccountStatus.ACTIVE);
        userRepository.save(instructor);

        notificationService.send(instructor, "Instructor Account Approved",
                "Your instructor application has been approved. Welcome to the Learnova teaching workspace!",
                "INSTRUCTOR_APPROVED", "/instructor/dashboard");
        try {
            emailService.sendInstructorApproved(instructor.getEmail(), instructor.getFullName(), note);
        } catch (Exception ignored) { /* email delivery error shouldn't roll back approval */ }
        auditService.log(admin, "INSTRUCTOR_APPROVED", "User", instructor.getId(),
                "Approved instructor " + instructor.getEmail());
        return ApprovalRequestDto.from(r);
    }

    @PostMapping("/instructor-requests/{id}/reject")
    @Transactional
    public ApprovalRequestDto reject(@PathVariable Long id, @Valid @RequestBody(required = false) ReviewNoteRequest req) {
        User admin = securityUtils.requireRole(Role.ADMIN);
        InstructorApprovalRequest r = approvalRepo.findById(id)
                .orElseThrow(() -> ApiException.notFound("Instructor approval request not found."));
        if (r.isDemo() != admin.isDemo()) {
            throw ApiException.forbidden("DEMO_ISOLATION", "Demo and non-demo records are isolated.");
        }
        String reason = (req != null && req.note() != null && !req.note().isBlank())
                ? req.note().trim()
                : "Application did not meet verification requirements.";
        r.setStatus(ApprovalStatus.REJECTED);
        r.setReviewNote(reason);
        r.setReviewedBy(admin);
        r.setReviewedAt(Instant.now());
        approvalRepo.save(r);

        User instructor = r.getUser();
        instructor.setStatus(AccountStatus.REJECTED);
        userRepository.save(instructor);

        notificationService.send(instructor, "Instructor Application Update",
                "Your instructor application was not approved: " + reason,
                "INSTRUCTOR_REJECTED", "/pending-approval");
        try {
            emailService.sendInstructorRejected(instructor.getEmail(), instructor.getFullName(), reason);
        } catch (Exception ignored) { }
        auditService.log(admin, "INSTRUCTOR_REJECTED", "User", instructor.getId(),
                "Rejected instructor " + instructor.getEmail() + ": " + reason);
        return ApprovalRequestDto.from(r);
    }

    @GetMapping("/users")
    public PageResponse<AuthDtos.UserDto> listUsers(
            @RequestParam(required = false) Role role,
            @RequestParam(required = false) AccountStatus status,
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        User admin = securityUtils.requireRole(Role.ADMIN);
        String query = (q == null || q.isBlank()) ? null : q.trim();
        var result = userRepository.searchUsers(admin.isDemo(), role, status, query, PageRequest.of(page, Math.min(size, 100)));
        return PageResponse.from(result.map(AuthDtos.UserDto::from));
    }

    @PatchMapping("/users/{id}/status")
    @Transactional
    public AuthDtos.UserDto updateUserStatus(@PathVariable Long id, @RequestBody StatusUpdateRequest req) {
        User admin = securityUtils.requireRole(Role.ADMIN);
        User target = userRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("User not found."));
        if (target.isDemo() != admin.isDemo()) {
            throw ApiException.forbidden("DEMO_ISOLATION", "Demo and non-demo users are isolated.");
        }
        if (target.getId().equals(admin.getId())) {
            throw ApiException.badRequest("SELF_MODIFICATION", "You cannot disable your own admin account.");
        }
        target.setStatus(req.status());
        userRepository.save(target);
        auditService.log(admin, "USER_STATUS_CHANGED", "User", target.getId(),
                "Changed status of " + target.getEmail() + " to " + req.status());
        return AuthDtos.UserDto.from(target);
    }

    @GetMapping("/audit-logs")
    public PageResponse<AuditLog> listAuditLogs(@RequestParam(defaultValue = "0") int page,
                                                @RequestParam(defaultValue = "30") int size) {
        User admin = securityUtils.requireRole(Role.ADMIN);
        return PageResponse.from(auditLogRepository.findByDemoOrderByCreatedAtDesc(admin.isDemo(), PageRequest.of(page, Math.min(size, 100))));
    }

    @GetMapping("/settings")
    public List<SettingDto> listSettings() {
        securityUtils.requireRole(Role.ADMIN);
        return settingRepository.findAll().stream()
                .map(s -> new SettingDto(s.getKey(), s.getValue(), s.getDescription(), s.getUpdatedAt()))
                .toList();
    }

    @PutMapping("/settings/{key}")
    @Transactional
    public SettingDto updateSetting(@PathVariable String key, @Valid @RequestBody UpdateSettingRequest req) {
        User admin = securityUtils.requireRole(Role.ADMIN);
        PlatformSetting s = settingRepository.findById(key)
                .orElseThrow(() -> ApiException.notFound("Setting not found."));
        s.setValue(req.value() == null ? "" : req.value().trim());
        s = settingRepository.save(s);
        auditService.log(admin, "SETTING_UPDATED", "PlatformSetting", key, "Updated value to " + s.getValue());
        return new SettingDto(s.getKey(), s.getValue(), s.getDescription(), s.getUpdatedAt());
    }
}
