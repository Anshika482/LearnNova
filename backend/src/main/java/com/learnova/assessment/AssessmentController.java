package com.learnova.assessment;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.learnova.common.ApiException;
import com.learnova.common.AuditService;
import com.learnova.entity.*;
import com.learnova.notification.NotificationService;
import com.learnova.repository.*;
import com.learnova.security.SecurityUtils;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.*;

@RestController
@RequestMapping("/api/assessments")
@Transactional(readOnly = true)
public class AssessmentController {
    private final AssessmentRepository assessmentRepository;
    private final CourseRepository courseRepository;
    private final QuestionRepository questionRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final AssessmentAttemptRepository attemptRepository;
    private final SecurityUtils securityUtils;
    private final NotificationService notificationService;
    private final AuditService auditService;
    private final ObjectMapper objectMapper;

    public AssessmentController(AssessmentRepository assessmentRepository,
                                CourseRepository courseRepository,
                                QuestionRepository questionRepository,
                                EnrollmentRepository enrollmentRepository,
                                AssessmentAttemptRepository attemptRepository,
                                SecurityUtils securityUtils,
                                NotificationService notificationService,
                                AuditService auditService,
                                ObjectMapper objectMapper) {
        this.assessmentRepository = assessmentRepository;
        this.courseRepository = courseRepository;
        this.questionRepository = questionRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.attemptRepository = attemptRepository;
        this.securityUtils = securityUtils;
        this.notificationService = notificationService;
        this.auditService = auditService;
        this.objectMapper = objectMapper;
    }

    public record CreateAssessmentRequest(
            @NotNull Long courseId,
            @NotBlank @Size(min = 3, max = 180) String title,
            String description,
            String instructions,
            @Min(1) @Max(300) int durationMinutes,
            @DecimalMin("0") @DecimalMax("100") BigDecimal passingPercentage,
            Instant availableFrom,
            Instant availableUntil,
            @Min(1) @Max(10) int maxAttempts,
            boolean shuffleQuestions,
            boolean shuffleOptions,
            String resultVisibility,
            String explanationVisibility,
            boolean practice,
            @NotEmpty List<Long> questionIds
    ) {}

    public record AssessmentSummaryDto(
            Long id, Long courseId, String courseTitle, String title, String description,
            String instructions, int durationMinutes, BigDecimal totalMarks,
            BigDecimal passingPercentage, Instant availableFrom, Instant availableUntil,
            int maxAttempts, boolean shuffleQuestions, boolean shuffleOptions,
            String resultVisibility, String explanationVisibility,
            AssessmentStatus status, boolean practice, int questionCount,
            int attemptsUsed, Long activeAttemptId, Long latestAttemptId,
            BigDecimal latestPercentage, Instant createdAt
    ) {}

    public record AssessmentQuestionPreviewDto(
            Long id, Long sourceQuestionId, int order, BigDecimal marks,
            String text, QuestionType type, DifficultyLevel difficulty, String topic,
            String correctAnswer, String explanation, List<Map<String, Object>> options
    ) {}

    @PostMapping
    @Transactional
    public ResponseEntity<AssessmentSummaryDto> create(@Valid @RequestBody CreateAssessmentRequest req) {
        User instructor = securityUtils.requireRole(Role.INSTRUCTOR);
        Course course = courseRepository.findById(req.courseId())
                .orElseThrow(() -> ApiException.notFound("Course not found."));
        if (!course.getInstructor().getId().equals(instructor.getId())) {
            throw ApiException.forbidden("FORBIDDEN", "You can only create assessments for your own courses.");
        }
        if (req.availableFrom() != null && req.availableUntil() != null
                && !req.availableUntil().isAfter(req.availableFrom())) {
            throw ApiException.badRequest("INVALID_DATES", "Availability end time must be after the start time.");
        }

        List<Question> selected = questionRepository.findAllById(req.questionIds());
        if (selected.isEmpty()) {
            throw ApiException.badRequest("NO_QUESTIONS", "Select at least one approved question.");
        }
        for (Question q : selected) {
            if (!q.getInstructor().getId().equals(instructor.getId()) || !q.getCourse().getId().equals(course.getId())) {
                throw ApiException.forbidden("FORBIDDEN", "All questions must belong to your course.");
            }
            if (q.getReviewStatus() != QuestionReviewStatus.APPROVED) {
                throw ApiException.badRequest("QUESTION_NOT_APPROVED",
                        "Only approved questions can be added to an assessment. Please review question #" + q.getId());
            }
        }

        Assessment a = new Assessment();
        a.setCourse(course);
        a.setInstructor(instructor);
        a.setTitle(req.title().trim());
        a.setDescription(req.description());
        a.setInstructions(req.instructions());
        a.setDurationMinutes(req.durationMinutes());
        a.setPassingPercentage(req.passingPercentage() != null ? req.passingPercentage() : new BigDecimal("50.00"));
        a.setAvailableFrom(req.availableFrom());
        a.setAvailableUntil(req.availableUntil());
        a.setMaxAttempts(req.maxAttempts());
        a.setShuffleQuestions(req.shuffleQuestions());
        a.setShuffleOptions(req.shuffleOptions());
        a.setResultVisibility(req.resultVisibility() != null ? req.resultVisibility() : "IMMEDIATE");
        a.setExplanationVisibility(req.explanationVisibility() != null ? req.explanationVisibility() : "AFTER_SUBMIT");
        a.setPractice(req.practice());
        a.setStatus(AssessmentStatus.DRAFT);
        a.setDemo(instructor.isDemo());

        BigDecimal total = BigDecimal.ZERO;
        int order = 0;
        for (Question q : selected) {
            AssessmentQuestion aq = new AssessmentQuestion();
            aq.setAssessment(a);
            aq.setQuestionId(q.getId());
            aq.setQuestionOrder(order++);
            aq.setMarks(q.getMarks());
            aq.setSnapshotText(q.getQuestionText());
            aq.setSnapshotType(q.getQuestionType());
            aq.setSnapshotDifficulty(q.getDifficulty());
            aq.setSnapshotTopic(q.getTopicName());
            aq.setSnapshotCorrectAnswer(q.getCorrectAnswer());
            aq.setSnapshotExplanation(q.getExplanation());
            aq.setSnapshotOptionsJson(serializeOptions(q));
            aq.setSnapshotSourceJson(serializeSources(q));
            a.getQuestions().add(aq);
            total = total.add(q.getMarks());
        }
        a.setTotalMarks(total);
        a = assessmentRepository.save(a);
        auditService.log(instructor, "ASSESSMENT_CREATED", "Assessment", a.getId(), "Created assessment: " + a.getTitle());
        return ResponseEntity.status(HttpStatus.CREATED).body(toSummary(a, null));
    }

    @GetMapping("/mine")
    public List<AssessmentSummaryDto> listMine() {
        User user = securityUtils.requireActiveUser();
        if (user.getRole() == Role.INSTRUCTOR) {
            return assessmentRepository.findByInstructorIdOrderByCreatedAtDesc(user.getId()).stream()
                    .map(a -> toSummary(a, null)).toList();
        }
        List<Long> courseIds = enrollmentRepository.findByStudentIdOrderByEnrolledAtDesc(user.getId()).stream()
                .map(e -> e.getCourse().getId()).toList();
        if (courseIds.isEmpty()) return List.of();
        return assessmentRepository.findByCourseIdInAndStatusOrderByCreatedAtDesc(courseIds, AssessmentStatus.PUBLISHED).stream()
                .map(a -> toSummary(a, user.getId())).toList();
    }

    @GetMapping("/course/{courseId}")
    public List<AssessmentSummaryDto> listByCourse(@PathVariable Long courseId) {
        User user = securityUtils.requireActiveUser();
        Course course = courseRepository.findById(courseId)
                .orElseThrow(() -> ApiException.notFound("Course not found."));
        if (user.getRole() == Role.INSTRUCTOR && course.getInstructor().getId().equals(user.getId())) {
            return assessmentRepository.findByCourseIdOrderByCreatedAtDesc(courseId).stream()
                    .map(a -> toSummary(a, null)).toList();
        }
        if (user.getRole() == Role.STUDENT && enrollmentRepository.existsByCourseIdAndStudentId(courseId, user.getId())) {
            return assessmentRepository.findByCourseIdAndStatusOrderByCreatedAtDesc(courseId, AssessmentStatus.PUBLISHED).stream()
                    .map(a -> toSummary(a, user.getId())).toList();
        }
        throw ApiException.forbidden("FORBIDDEN", "Access denied.");
    }

    @GetMapping("/{id}")
    public Map<String, Object> getById(@PathVariable Long id) {
        User user = securityUtils.requireActiveUser();
        Assessment a = assessmentRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Assessment not found."));
        if (user.isDemo() != a.isDemo()) {
            throw ApiException.forbidden("DEMO_ISOLATION", "Demo and non-demo assessments are isolated.");
        }
        if (user.getRole() == Role.INSTRUCTOR && a.getInstructor().getId().equals(user.getId())) {
            List<AssessmentQuestionPreviewDto> qs = a.getQuestions().stream()
                    .map(q -> new AssessmentQuestionPreviewDto(
                            q.getId(), q.getQuestionId(), q.getQuestionOrder(), q.getMarks(),
                            q.getSnapshotText(), q.getSnapshotType(), q.getSnapshotDifficulty(), q.getSnapshotTopic(),
                            q.getSnapshotCorrectAnswer(), q.getSnapshotExplanation(), parseJsonList(q.getSnapshotOptionsJson())))
                    .toList();
            return Map.of("assessment", toSummary(a, null), "questions", qs);
        }
        if (user.getRole() == Role.STUDENT
                && a.getStatus() == AssessmentStatus.PUBLISHED
                && enrollmentRepository.existsByCourseIdAndStudentId(a.getCourse().getId(), user.getId())) {
            // NEVER expose questions or correct answers before student starts an attempt
            return Map.of("assessment", toSummary(a, user.getId()));
        }
        throw ApiException.forbidden("FORBIDDEN", "You do not have access to this assessment.");
    }

    @PostMapping("/{id}/publish")
    @Transactional
    public AssessmentSummaryDto publish(@PathVariable Long id) {
        User instructor = securityUtils.requireRole(Role.INSTRUCTOR);
        Assessment a = assessmentRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Assessment not found."));
        if (!a.getInstructor().getId().equals(instructor.getId())) {
            throw ApiException.forbidden("FORBIDDEN", "You can only publish your own assessments.");
        }
        if (a.getQuestions().isEmpty()) {
            throw ApiException.badRequest("NO_QUESTIONS", "Add at least one approved question before publishing.");
        }
        if (a.getDurationMinutes() < 1 || a.getTotalMarks().compareTo(BigDecimal.ZERO) <= 0) {
            throw ApiException.badRequest("INVALID_SETTINGS", "Assessment duration and total marks must be positive.");
        }
        a.setStatus(AssessmentStatus.PUBLISHED);
        a = assessmentRepository.save(a);

        for (Enrollment en : enrollmentRepository.findByCourseIdOrderByEnrolledAtDesc(a.getCourse().getId())) {
            notificationService.send(en.getStudent(), "New Assessment Published",
                    "\"" + a.getTitle() + "\" is now available in " + a.getCourse().getTitle() + ".",
                    "NEW_ASSESSMENT", "/student/assessments/" + a.getId());
        }
        auditService.log(instructor, "ASSESSMENT_PUBLISHED", "Assessment", a.getId(), "Published " + a.getTitle());
        return toSummary(a, null);
    }

    @PostMapping("/{id}/close")
    @Transactional
    public AssessmentSummaryDto close(@PathVariable Long id) {
        User instructor = securityUtils.requireRole(Role.INSTRUCTOR);
        Assessment a = assessmentRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Assessment not found."));
        if (!a.getInstructor().getId().equals(instructor.getId())) {
            throw ApiException.forbidden("FORBIDDEN", "Access denied.");
        }
        a.setStatus(AssessmentStatus.CLOSED);
        a = assessmentRepository.save(a);
        return toSummary(a, null);
    }

    private AssessmentSummaryDto toSummary(Assessment a, Long studentId) {
        int attemptsUsed = 0;
        Long activeAttemptId = null;
        Long latestAttemptId = null;
        BigDecimal latestPct = null;
        if (studentId != null) {
            List<AssessmentAttempt> atts = attemptRepository.findByAssessmentIdAndStudentIdOrderByAttemptNumberDesc(a.getId(), studentId);
            attemptsUsed = atts.size();
            for (AssessmentAttempt att : atts) {
                if (att.getStatus() == AttemptStatus.IN_PROGRESS && activeAttemptId == null) {
                    activeAttemptId = att.getId();
                } else if (latestAttemptId == null && att.getStatus() != AttemptStatus.IN_PROGRESS) {
                    latestAttemptId = att.getId();
                    latestPct = att.getPercentage();
                }
            }
        }
        return new AssessmentSummaryDto(
                a.getId(), a.getCourse().getId(), a.getCourse().getTitle(), a.getTitle(),
                a.getDescription(), a.getInstructions(), a.getDurationMinutes(), a.getTotalMarks(),
                a.getPassingPercentage(), a.getAvailableFrom(), a.getAvailableUntil(),
                a.getMaxAttempts(), a.isShuffleQuestions(), a.isShuffleOptions(),
                a.getResultVisibility(), a.getExplanationVisibility(),
                a.getStatus(), a.isPractice(), a.getQuestions().size(),
                attemptsUsed, activeAttemptId, latestAttemptId, latestPct, a.getCreatedAt()
        );
    }

    private String serializeOptions(Question q) {
        try {
            List<Map<String, Object>> opts = q.getOptions().stream()
                    .map(o -> Map.<String, Object>of("key", o.getOptionKey(), "text", o.getOptionText()))
                    .toList();
            return objectMapper.writeValueAsString(opts);
        } catch (Exception e) {
            return "[]";
        }
    }

    private String serializeSources(Question q) {
        try {
            List<Map<String, Object>> srcs = q.getSources().stream()
                    .map(s -> {
                        Map<String, Object> m = new LinkedHashMap<>();
                        m.put("documentName", s.getDocumentName());
                        m.put("pageNumber", s.getPageNumber());
                        m.put("sectionHeading", s.getSectionHeading());
                        m.put("excerpt", s.getExcerpt());
                        m.put("verified", s.isVerified());
                        return m;
                    }).toList();
            return objectMapper.writeValueAsString(srcs);
        } catch (Exception e) {
            return "[]";
        }
    }

    @SuppressWarnings("unchecked")
    private List<Map<String, Object>> parseJsonList(String json) {
        try {
            if (json == null || json.isBlank()) return List.of();
            return objectMapper.readValue(json, List.class);
        } catch (Exception e) {
            return List.of();
        }
    }
}
