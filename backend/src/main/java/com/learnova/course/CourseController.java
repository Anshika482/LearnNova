package com.learnova.course;

import com.learnova.common.ApiException;
import com.learnova.common.AuditService;
import com.learnova.common.PageResponse;
import com.learnova.entity.*;
import com.learnova.notification.NotificationService;
import com.learnova.repository.*;
import com.learnova.security.SecurityUtils;
import com.learnova.security.UserPrincipal;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/courses")
@Transactional(readOnly = true)
public class CourseController {
    private final CourseRepository courseRepository;
    private final TopicRepository topicRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final StudyMaterialRepository materialRepository;
    private final AssessmentRepository assessmentRepository;
    private final SecurityUtils securityUtils;
    private final NotificationService notificationService;
    private final AuditService auditService;

    public CourseController(CourseRepository courseRepository,
                            TopicRepository topicRepository,
                            EnrollmentRepository enrollmentRepository,
                            StudyMaterialRepository materialRepository,
                            AssessmentRepository assessmentRepository,
                            SecurityUtils securityUtils,
                            NotificationService notificationService,
                            AuditService auditService) {
        this.courseRepository = courseRepository;
        this.topicRepository = topicRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.materialRepository = materialRepository;
        this.assessmentRepository = assessmentRepository;
        this.securityUtils = securityUtils;
        this.notificationService = notificationService;
        this.auditService = auditService;
    }

    public record CourseDto(
            Long id,
            Long instructorId,
            String instructorName,
            String title,
            String description,
            String category,
            DifficultyLevel difficulty,
            String learningObjectives,
            String thumbnailUrl,
            CourseStatus status,
            long enrollmentCount,
            long materialCount,
            long assessmentCount,
            boolean enrolled,
            List<TopicDto> topics,
            Instant createdAt,
            Instant updatedAt
    ) {}

    public record TopicDto(Long id, String name, String description) {
        static TopicDto from(Topic t) { return new TopicDto(t.getId(), t.getName(), t.getDescription()); }
    }

    public record CourseRequest(
            @NotBlank @Size(min = 3, max = 180) String title,
            @NotBlank @Size(min = 10, max = 4000) String description,
            @NotBlank @Size(max = 100) String category,
            @NotNull DifficultyLevel difficulty,
            @Size(max = 2000) String learningObjectives,
            @Size(max = 500) String thumbnailUrl
    ) {}

    public record TopicRequest(@NotBlank @Size(max = 140) String name, @Size(max = 450) String description) {}

    public record EnrolledStudentDto(Long studentId, String fullName, String email, String institution, Instant enrolledAt) {}

    @GetMapping
    public PageResponse<CourseDto> browse(
            @RequestParam(required = false) String category,
            @RequestParam(required = false) DifficultyLevel difficulty,
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "false") boolean demo,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        UserPrincipal principal = securityUtils.currentPrincipalOrNull();
        boolean isDemoScope = principal != null ? principal.isDemo() : demo;
        String cat = (category == null || category.isBlank()) ? null : category.trim();
        String query = (q == null || q.isBlank()) ? null : q.trim();
        var paged = courseRepository.searchPublished(CourseStatus.PUBLISHED, isDemoScope, cat, difficulty, query,
                PageRequest.of(page, Math.min(size, 50)));
        Long studentId = principal != null ? principal.getId() : null;
        return PageResponse.from(paged.map(c -> toDto(c, studentId, false)));
    }

    @GetMapping("/mine")
    public List<CourseDto> myCourses() {
        User user = securityUtils.requireActiveUser();
        if (user.getRole() == Role.INSTRUCTOR) {
            return courseRepository.findByInstructorIdOrderByUpdatedAtDesc(user.getId()).stream()
                    .map(c -> toDto(c, null, true)).toList();
        }
        return enrollmentRepository.findByStudentIdOrderByEnrolledAtDesc(user.getId()).stream()
                .map(e -> toDto(e.getCourse(), user.getId(), false)).toList();
    }

    @GetMapping("/{id}")
    public CourseDto getById(@PathVariable Long id) {
        Course course = courseRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Course not found."));
        UserPrincipal principal = securityUtils.currentPrincipalOrNull();
        Long viewerId = principal != null ? principal.getId() : null;

        if (course.getStatus() != CourseStatus.PUBLISHED) {
            if (principal == null) {
                throw ApiException.notFound("Course not found.");
            }
            boolean isOwner = course.getInstructor().getId().equals(viewerId);
            boolean isAdmin = principal.getRole() == Role.ADMIN && principal.isDemo() == course.isDemo();
            if (!isOwner && !isAdmin) {
                throw ApiException.notFound("Course not found.");
            }
        }
        if (principal != null && principal.isDemo() != course.isDemo()) {
            throw ApiException.forbidden("DEMO_ISOLATION", "Demo and non-demo courses are isolated.");
        }
        return toDto(course, viewerId, true);
    }

    @PostMapping
    @Transactional
    public ResponseEntity<CourseDto> create(@Valid @RequestBody CourseRequest req) {
        User instructor = securityUtils.requireRole(Role.INSTRUCTOR);
        Course c = new Course();
        c.setInstructor(instructor);
        c.setTitle(req.title().trim());
        c.setDescription(req.description().trim());
        c.setCategory(req.category().trim());
        c.setDifficulty(req.difficulty());
        c.setLearningObjectives(req.learningObjectives());
        c.setThumbnailUrl(req.thumbnailUrl());
        c.setStatus(CourseStatus.DRAFT);
        c.setDemo(instructor.isDemo());
        c = courseRepository.save(c);
        auditService.log(instructor, "COURSE_CREATED", "Course", c.getId(), "Created course: " + c.getTitle());
        return ResponseEntity.status(HttpStatus.CREATED).body(toDto(c, null, true));
    }

    @PutMapping("/{id}")
    @Transactional
    public CourseDto update(@PathVariable Long id, @Valid @RequestBody CourseRequest req) {
        User instructor = securityUtils.requireRole(Role.INSTRUCTOR);
        Course c = requireOwnedCourse(id, instructor);
        c.setTitle(req.title().trim());
        c.setDescription(req.description().trim());
        c.setCategory(req.category().trim());
        c.setDifficulty(req.difficulty());
        c.setLearningObjectives(req.learningObjectives());
        c.setThumbnailUrl(req.thumbnailUrl());
        c = courseRepository.save(c);
        auditService.log(instructor, "COURSE_UPDATED", "Course", c.getId(), "Updated course: " + c.getTitle());
        return toDto(c, null, true);
    }

    @PostMapping("/{id}/publish")
    @Transactional
    public CourseDto publish(@PathVariable Long id) {
        User instructor = securityUtils.requireRole(Role.INSTRUCTOR);
        Course c = requireOwnedCourse(id, instructor);
        c.setStatus(CourseStatus.PUBLISHED);
        c = courseRepository.save(c);
        auditService.log(instructor, "COURSE_PUBLISHED", "Course", c.getId(), "Published course: " + c.getTitle());
        return toDto(c, null, true);
    }

    @PostMapping("/{id}/archive")
    @Transactional
    public CourseDto archive(@PathVariable Long id) {
        User instructor = securityUtils.requireRole(Role.INSTRUCTOR);
        Course c = requireOwnedCourse(id, instructor);
        c.setStatus(CourseStatus.ARCHIVED);
        c = courseRepository.save(c);
        auditService.log(instructor, "COURSE_ARCHIVED", "Course", c.getId(), "Archived course: " + c.getTitle());
        return toDto(c, null, true);
    }

    @PostMapping("/{id}/enroll")
    @Transactional
    public Map<String, Object> enroll(@PathVariable Long id) {
        User student = securityUtils.requireRole(Role.STUDENT);
        Course course = courseRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Course not found."));
        if (course.isDemo() != student.isDemo()) {
            throw ApiException.forbidden("DEMO_ISOLATION", "Demo students can only enroll in demo courses.");
        }
        if (course.getStatus() != CourseStatus.PUBLISHED) {
            throw ApiException.badRequest("COURSE_UNAVAILABLE", "This course is not open for enrollment.");
        }
        if (enrollmentRepository.existsByCourseIdAndStudentId(course.getId(), student.getId())) {
            throw ApiException.conflict("ALREADY_ENROLLED", "You are already enrolled in this course.");
        }
        Enrollment e = new Enrollment();
        e.setCourse(course);
        e.setStudent(student);
        e.setStatus("ACTIVE");
        e.setLastAccessedAt(Instant.now());
        enrollmentRepository.save(e);

        notificationService.send(student, "Enrollment Confirmed",
                "You are now enrolled in \"" + course.getTitle() + "\".",
                "ENROLLMENT", "/student/courses/" + course.getId());
        notificationService.send(course.getInstructor(), "New Student Enrolled",
                student.getFullName() + " enrolled in \"" + course.getTitle() + "\".",
                "NEW_ENROLLMENT", "/instructor/courses/" + course.getId() + "/students");
        auditService.log(student, "COURSE_ENROLLED", "Course", course.getId(), "Enrolled in " + course.getTitle());
        return Map.of("enrolled", true, "courseId", course.getId(), "message", "Successfully enrolled.");
    }

    @GetMapping("/{id}/students")
    public List<EnrolledStudentDto> listEnrolledStudents(@PathVariable Long id) {
        User instructor = securityUtils.requireRole(Role.INSTRUCTOR);
        Course course = requireOwnedCourse(id, instructor);
        return enrollmentRepository.findByCourseIdOrderByEnrolledAtDesc(course.getId()).stream()
                .map(e -> new EnrolledStudentDto(
                        e.getStudent().getId(),
                        e.getStudent().getFullName(),
                        e.getStudent().getEmail(),
                        e.getStudent().getInstitution(),
                        e.getEnrolledAt()
                )).toList();
    }

    @PostMapping("/{id}/topics")
    @Transactional
    public TopicDto addTopic(@PathVariable Long id, @Valid @RequestBody TopicRequest req) {
        User instructor = securityUtils.requireRole(Role.INSTRUCTOR);
        Course course = requireOwnedCourse(id, instructor);
        Topic t = topicRepository.findByCourseIdAndNameIgnoreCase(course.getId(), req.name().trim())
                .orElseGet(() -> {
                    Topic created = new Topic();
                    created.setCourse(course);
                    created.setName(req.name().trim());
                    return created;
                });
        t.setDescription(req.description());
        return TopicDto.from(topicRepository.save(t));
    }

    @GetMapping("/{id}/public-topics")
    public List<TopicDto> listTopics(@PathVariable Long id) {
        return topicRepository.findByCourseIdOrderByNameAsc(id).stream().map(TopicDto::from).toList();
    }

    private Course requireOwnedCourse(Long courseId, User instructor) {
        Course course = courseRepository.findById(courseId)
                .orElseThrow(() -> ApiException.notFound("Course not found."));
        if (!course.getInstructor().getId().equals(instructor.getId())) {
            throw ApiException.forbidden("FORBIDDEN", "You can only manage your own courses.");
        }
        return course;
    }

    private CourseDto toDto(Course c, Long viewerId, boolean includeTopics) {
        boolean enrolled = viewerId != null && enrollmentRepository.existsByCourseIdAndStudentId(c.getId(), viewerId);
        List<TopicDto> topics = includeTopics
                ? topicRepository.findByCourseIdOrderByNameAsc(c.getId()).stream().map(TopicDto::from).toList()
                : List.of();
        return new CourseDto(
                c.getId(), c.getInstructor().getId(), c.getInstructor().getFullName(),
                c.getTitle(), c.getDescription(), c.getCategory(), c.getDifficulty(),
                c.getLearningObjectives(), c.getThumbnailUrl(), c.getStatus(),
                enrollmentRepository.countByCourseId(c.getId()),
                materialRepository.countByCourseId(c.getId()),
                assessmentRepository.countByCourseIdAndStatus(c.getId(), AssessmentStatus.PUBLISHED),
                enrolled, topics, c.getCreatedAt(), c.getUpdatedAt()
        );
    }
}
