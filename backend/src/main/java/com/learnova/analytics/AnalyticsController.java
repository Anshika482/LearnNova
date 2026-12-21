package com.learnova.analytics;

import com.learnova.common.ApiException;
import com.learnova.entity.*;
import com.learnova.repository.*;
import com.learnova.security.SecurityUtils;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/analytics")
@Transactional(readOnly = true)
public class AnalyticsController {
    private final CourseRepository courseRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final StudyMaterialRepository materialRepository;
    private final AssessmentRepository assessmentRepository;
    private final AssessmentAttemptRepository attemptRepository;
    private final StudentTopicMasteryRepository masteryRepository;
    private final PracticeSessionRepository practiceRepository;
    private final SecurityUtils securityUtils;

    public AnalyticsController(CourseRepository courseRepository,
                               EnrollmentRepository enrollmentRepository,
                               StudyMaterialRepository materialRepository,
                               AssessmentRepository assessmentRepository,
                               AssessmentAttemptRepository attemptRepository,
                               StudentTopicMasteryRepository masteryRepository,
                               PracticeSessionRepository practiceRepository,
                               SecurityUtils securityUtils) {
        this.courseRepository = courseRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.materialRepository = materialRepository;
        this.assessmentRepository = assessmentRepository;
        this.attemptRepository = attemptRepository;
        this.masteryRepository = masteryRepository;
        this.practiceRepository = practiceRepository;
        this.securityUtils = securityUtils;
    }

    public record MasteryItemDto(
            Long courseId, String courseTitle, String topicName,
            int totalAnswered, int correctCount, BigDecimal masteryScore,
            MasteryLevel masteryLevel, Instant lastAssessedAt
    ) {}

    public record ScorePointDto(String assessmentTitle, String courseTitle, BigDecimal percentage, Instant submittedAt) {}

    public record HeatmapCellDto(String topic, Double score, int totalAnswered, MasteryLevel level) {}
    public record HeatmapRowDto(Long studentId, String studentName, List<HeatmapCellDto> cells, Double averageScore) {}
    public record HeatmapInsightDto(String severity, String title, String description, String topic) {}

    @GetMapping("/student")
    public Map<String, Object> studentDashboard() {
        User student = securityUtils.requireRole(Role.STUDENT);
        List<Enrollment> enrollments = enrollmentRepository.findByStudentIdOrderByEnrolledAtDesc(student.getId());
        List<AssessmentAttempt> attempts = attemptRepository.findByStudentIdOrderByStartedAtDesc(student.getId()).stream()
                .filter(a -> a.getStatus() != AttemptStatus.IN_PROGRESS)
                .toList();
        List<Long> courseIds = enrollments.stream().map(e -> e.getCourse().getId()).toList();
        List<Assessment> publishedAssessments = courseIds.isEmpty() ? List.of() :
                assessmentRepository.findByCourseIdInAndStatusOrderByCreatedAtDesc(courseIds, AssessmentStatus.PUBLISHED);

        Set<Long> completedAssessmentIds = attempts.stream().map(a -> a.getAssessment().getId()).collect(Collectors.toSet());
        List<Assessment> upcoming = publishedAssessments.stream()
                .filter(a -> !completedAssessmentIds.contains(a.getId()))
                .limit(5).toList();

        double avgScore = attempts.isEmpty() ? 0.0 :
                attempts.stream().mapToDouble(a -> a.getPercentage().doubleValue()).average().orElse(0.0);
        int progressPct = publishedAssessments.isEmpty() ? 0 :
                (int) Math.min(100, Math.round((completedAssessmentIds.size() * 100.0) / publishedAssessments.size()));

        List<MasteryItemDto> mastery = masteryRepository.findByStudentIdOrderByMasteryScoreAsc(student.getId()).stream()
                .map(m -> new MasteryItemDto(
                        m.getCourse().getId(), m.getCourse().getTitle(), m.getTopicName(),
                        m.getTotalAnswered(), m.getCorrectCount(), m.getMasteryScore(),
                        m.getMasteryLevel(), m.getLastAssessedAt()))
                .toList();

        List<ScorePointDto> trend = attempts.stream()
                .sorted(Comparator.comparing(AssessmentAttempt::getStartedAt))
                .map(a -> new ScorePointDto(a.getAssessment().getTitle(), a.getAssessment().getCourse().getTitle(),
                        a.getPercentage(), a.getSubmittedAt()))
                .toList();

        List<Map<String, Object>> courseProgress = enrollments.stream().map(e -> {
            Course c = e.getCourse();
            long totalAssess = publishedAssessments.stream().filter(a -> a.getCourse().getId().equals(c.getId())).count();
            long doneAssess = attempts.stream().filter(a -> a.getAssessment().getCourse().getId().equals(c.getId()))
                    .map(a -> a.getAssessment().getId()).distinct().count();
            int pct = totalAssess == 0 ? 0 : (int) Math.round((doneAssess * 100.0) / totalAssess);
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("courseId", c.getId());
            m.put("title", c.getTitle());
            m.put("category", c.getCategory());
            m.put("instructorName", c.getInstructor().getFullName());
            m.put("thumbnailUrl", c.getThumbnailUrl());
            m.put("progress", pct);
            m.put("completedAssessments", doneAssess);
            m.put("totalAssessments", totalAssess);
            m.put("materialCount", materialRepository.countByCourseId(c.getId()));
            return m;
        }).toList();

        List<Map<String, Object>> upcomingDtos = upcoming.stream().map(a -> Map.<String, Object>of(
                "id", a.getId(), "title", a.getTitle(), "courseId", a.getCourse().getId(),
                "courseTitle", a.getCourse().getTitle(), "durationMinutes", a.getDurationMinutes(),
                "totalMarks", a.getTotalMarks(), "questionCount", a.getQuestions().size()
        )).toList();

        long practiceCompleted = practiceRepository.findByStudentIdOrderByCreatedAtDesc(student.getId()).stream()
                .filter(p -> "COMPLETED".equals(p.getStatus())).count();

        return Map.ofEntries(
                Map.entry("enrolledCourses", enrollments.size()),
                Map.entry("completedAssessments", completedAssessmentIds.size()),
                Map.entry("averageScore", Math.round(avgScore * 10.0) / 10.0),
                Map.entry("overallProgress", progressPct),
                Map.entry("upcomingCount", upcoming.size()),
                Map.entry("practiceCompleted", practiceCompleted),
                Map.entry("courseProgress", courseProgress),
                Map.entry("upcomingAssessments", upcomingDtos),
                Map.entry("mastery", mastery),
                Map.entry("scoreTrend", trend),
                Map.entry("strongTopics", mastery.stream().filter(m -> m.masteryLevel() == MasteryLevel.MASTERED || m.masteryLevel() == MasteryLevel.PROFICIENT).toList()),
                Map.entry("developingTopics", mastery.stream().filter(m -> m.masteryLevel() == MasteryLevel.DEVELOPING).toList()),
                Map.entry("weakTopics", mastery.stream().filter(m -> m.masteryLevel() == MasteryLevel.NEEDS_PRACTICE).toList())
        );
    }

    @GetMapping("/mastery")
    public List<MasteryItemDto> mastery(@RequestParam(required = false) Long courseId) {
        User student = securityUtils.requireRole(Role.STUDENT);
        List<StudentTopicMastery> list = courseId != null
                ? masteryRepository.findByStudentIdAndCourseIdOrderByMasteryScoreAsc(student.getId(), courseId)
                : masteryRepository.findByStudentIdOrderByMasteryScoreAsc(student.getId());
        return list.stream().map(m -> new MasteryItemDto(
                m.getCourse().getId(), m.getCourse().getTitle(), m.getTopicName(),
                m.getTotalAnswered(), m.getCorrectCount(), m.getMasteryScore(),
                m.getMasteryLevel(), m.getLastAssessedAt()
        )).toList();
    }

    @GetMapping("/instructor")
    public Map<String, Object> instructorDashboard() {
        User instructor = securityUtils.requireRole(Role.INSTRUCTOR);
        List<Course> courses = courseRepository.findByInstructorIdOrderByUpdatedAtDesc(instructor.getId());
        long publishedCourses = courseRepository.countByInstructorIdAndStatus(instructor.getId(), CourseStatus.PUBLISHED);
        long enrolledStudents = enrollmentRepository.countDistinctStudentsByInstructor(instructor.getId());
        long materials = materialRepository.countByInstructorId(instructor.getId());
        long publishedAssessments = assessmentRepository.countByInstructorIdAndStatus(instructor.getId(), AssessmentStatus.PUBLISHED);

        List<AssessmentAttempt> attempts = attemptRepository.findByInstructorId(instructor.getId()).stream()
                .filter(a -> a.getStatus() != AttemptStatus.IN_PROGRESS)
                .toList();
        double avgPerformance = attempts.isEmpty() ? 0.0 :
                attempts.stream().mapToDouble(a -> a.getPercentage().doubleValue()).average().orElse(0.0);

        // Score distribution buckets
        int[] buckets = new int[5]; // 0-20, 21-40, 41-60, 61-80, 81-100
        for (AssessmentAttempt a : attempts) {
            double v = a.getPercentage().doubleValue();
            int idx = v <= 20 ? 0 : v <= 40 ? 1 : v <= 60 ? 2 : v <= 80 ? 3 : 4;
            buckets[idx]++;
        }
        List<Map<String, Object>> scoreDistribution = List.of(
                Map.of("range", "0-20%", "count", buckets[0]),
                Map.of("range", "21-40%", "count", buckets[1]),
                Map.of("range", "41-60%", "count", buckets[2]),
                Map.of("range", "61-80%", "count", buckets[3]),
                Map.of("range", "81-100%", "count", buckets[4])
        );

        // Weakest topics across instructor's courses
        Map<String, List<Double>> topicScores = new HashMap<>();
        for (Course c : courses) {
            for (StudentTopicMastery m : masteryRepository.findByCourseId(c.getId())) {
                if (m.getTotalAnswered() > 0) {
                    topicScores.computeIfAbsent(m.getTopicName(), k -> new ArrayList<>())
                            .add(m.getMasteryScore().doubleValue());
                }
            }
        }
        List<Map<String, Object>> topicAverages = topicScores.entrySet().stream()
                .map(e -> {
                    double avg = e.getValue().stream().mapToDouble(Double::doubleValue).average().orElse(0.0);
                    return Map.<String, Object>of(
                            "topic", e.getKey(),
                            "averageScore", Math.round(avg * 10.0) / 10.0,
                            "studentCount", e.getValue().size()
                    );
                })
                .sorted(Comparator.comparingDouble(m -> (Double) m.get("averageScore")))
                .toList();

        List<Map<String, Object>> courseComparison = courses.stream().map(c -> {
            List<AssessmentAttempt> cAtts = attempts.stream().filter(a -> a.getAssessment().getCourse().getId().equals(c.getId())).toList();
            double cAvg = cAtts.isEmpty() ? 0.0 : cAtts.stream().mapToDouble(a -> a.getPercentage().doubleValue()).average().orElse(0.0);
            return Map.<String, Object>of(
                    "courseId", c.getId(),
                    "title", c.getTitle(),
                    "status", c.getStatus().name(),
                    "students", enrollmentRepository.countByCourseId(c.getId()),
                    "materials", materialRepository.countByCourseId(c.getId()),
                    "attempts", cAtts.size(),
                    "averageScore", Math.round(cAvg * 10.0) / 10.0
            );
        }).toList();

        return Map.ofEntries(
                Map.entry("totalCourses", courses.size()),
                Map.entry("publishedCourses", publishedCourses),
                Map.entry("enrolledStudents", enrolledStudents),
                Map.entry("uploadedMaterials", materials),
                Map.entry("publishedAssessments", publishedAssessments),
                Map.entry("averagePerformance", Math.round(avgPerformance * 10.0) / 10.0),
                Map.entry("totalSubmissions", attempts.size()),
                Map.entry("scoreDistribution", scoreDistribution),
                Map.entry("topicAverages", topicAverages),
                Map.entry("weakestTopics", topicAverages.stream().limit(5).toList()),
                Map.entry("courseComparison", courseComparison)
        );
    }

    @GetMapping("/courses/{courseId}")
    public Map<String, Object> courseAnalytics(@PathVariable Long courseId) {
        User instructor = securityUtils.requireRole(Role.INSTRUCTOR);
        Course course = courseRepository.findById(courseId)
                .orElseThrow(() -> ApiException.notFound("Course not found."));
        if (!course.getInstructor().getId().equals(instructor.getId())) {
            throw ApiException.forbidden("FORBIDDEN", "Access denied.");
        }
        List<Enrollment> enrollments = enrollmentRepository.findByCourseIdOrderByEnrolledAtDesc(courseId);
        List<AssessmentAttempt> attempts = attemptRepository.findByCourseId(courseId).stream()
                .filter(a -> a.getStatus() != AttemptStatus.IN_PROGRESS).toList();
        double avg = attempts.isEmpty() ? 0.0 :
                attempts.stream().mapToDouble(a -> a.getPercentage().doubleValue()).average().orElse(0.0);

        List<Assessment> assessments = assessmentRepository.findByCourseIdOrderByCreatedAtDesc(courseId);
        List<Map<String, Object>> assessStats = assessments.stream().map(a -> {
            List<AssessmentAttempt> sub = attempts.stream().filter(x -> x.getAssessment().getId().equals(a.getId())).toList();
            double aAvg = sub.isEmpty() ? 0.0 : sub.stream().mapToDouble(x -> x.getPercentage().doubleValue()).average().orElse(0.0);
            int completionRate = enrollments.isEmpty() ? 0 :
                    (int) Math.min(100, Math.round((sub.stream().map(x -> x.getStudent().getId()).distinct().count() * 100.0) / enrollments.size()));
            return Map.<String, Object>of(
                    "assessmentId", a.getId(), "title", a.getTitle(), "status", a.getStatus().name(),
                    "submissions", sub.size(), "averageScore", Math.round(aAvg * 10.0) / 10.0,
                    "completionRate", completionRate
            );
        }).toList();

        return Map.of(
                "courseId", course.getId(),
                "courseTitle", course.getTitle(),
                "enrolledStudents", enrollments.size(),
                "totalAttempts", attempts.size(),
                "averageScore", Math.round(avg * 10.0) / 10.0,
                "assessmentStats", assessStats
        );
    }

    @GetMapping("/courses/{courseId}/heatmap")
    public Map<String, Object> heatmap(@PathVariable Long courseId,
                                       @RequestParam(required = false) String topic) {
        User instructor = securityUtils.requireRole(Role.INSTRUCTOR);
        Course course = courseRepository.findById(courseId)
                .orElseThrow(() -> ApiException.notFound("Course not found."));
        if (!course.getInstructor().getId().equals(instructor.getId())) {
            throw ApiException.forbidden("FORBIDDEN", "Access denied.");
        }

        List<Enrollment> enrollments = enrollmentRepository.findByCourseIdOrderByEnrolledAtDesc(courseId);
        List<StudentTopicMastery> masteries = masteryRepository.findByCourseId(courseId);

        Set<String> topicSet = new TreeSet<>();
        for (StudentTopicMastery m : masteries) {
            if (topic == null || topic.isBlank() || m.getTopicName().toLowerCase().contains(topic.trim().toLowerCase())) {
                topicSet.add(m.getTopicName());
            }
        }
        List<String> topics = new ArrayList<>(topicSet);

        Map<String, StudentTopicMastery> lookup = new HashMap<>();
        for (StudentTopicMastery m : masteries) {
            lookup.put(m.getStudent().getId() + "::" + m.getTopicName(), m);
        }

        List<HeatmapRowDto> rows = new ArrayList<>();
        Map<String, List<Double>> colValues = new LinkedHashMap<>();
        topics.forEach(t -> colValues.put(t, new ArrayList<>()));

        for (Enrollment e : enrollments) {
            User stu = e.getStudent();
            List<HeatmapCellDto> cells = new ArrayList<>();
            List<Double> studentScores = new ArrayList<>();
            for (String t : topics) {
                StudentTopicMastery m = lookup.get(stu.getId() + "::" + t);
                if (m == null || m.getTotalAnswered() == 0) {
                    cells.add(new HeatmapCellDto(t, null, 0, MasteryLevel.INSUFFICIENT_DATA));
                } else {
                    double v = m.getMasteryScore().doubleValue();
                    cells.add(new HeatmapCellDto(t, v, m.getTotalAnswered(), m.getMasteryLevel()));
                    studentScores.add(v);
                    colValues.get(t).add(v);
                }
            }
            Double rowAvg = studentScores.isEmpty() ? null :
                    BigDecimal.valueOf(studentScores.stream().mapToDouble(Double::doubleValue).average().orElse(0.0))
                            .setScale(1, RoundingMode.HALF_UP).doubleValue();
            rows.add(new HeatmapRowDto(stu.getId(), stu.getFullName(), cells, rowAvg));
        }

        List<Map<String, Object>> columnAverages = new ArrayList<>();
        String weakestTopic = null;
        double weakestAvg = Double.MAX_VALUE;
        for (String t : topics) {
            List<Double> vals = colValues.get(t);
            Double avg = vals.isEmpty() ? null :
                    Math.round(vals.stream().mapToDouble(Double::doubleValue).average().orElse(0.0) * 10.0) / 10.0;
            Map<String, Object> col = new LinkedHashMap<>();
            col.put("topic", t);
            col.put("average", avg);
            col.put("studentCount", vals.size());
            columnAverages.add(col);
            if (avg != null && avg < weakestAvg) {
                weakestAvg = avg;
                weakestTopic = t;
            }
        }

        List<HeatmapInsightDto> insights = new ArrayList<>();
        if (weakestTopic != null && weakestAvg < 70.0) {
            insights.add(new HeatmapInsightDto("warning",
                    "Lowest Class Average: " + weakestTopic,
                    String.format("Students average %.1f%% on %s. Consider assigning a targeted practice set.", weakestAvg, weakestTopic),
                    weakestTopic));
        }
        long strugglingStudents = rows.stream().filter(r -> r.averageScore() != null && r.averageScore() < 55.0).count();
        if (strugglingStudents > 0) {
            insights.add(new HeatmapInsightDto("attention",
                    strugglingStudents + " Student(s) May Need Support",
                    "Average topic mastery is below 55% for " + strugglingStudents + " enrolled student(s).",
                    weakestTopic));
        }

        return Map.of(
                "courseId", course.getId(),
                "courseTitle", course.getTitle(),
                "topics", topics,
                "rows", rows,
                "columnAverages", columnAverages,
                "insights", insights
        );
    }
}
