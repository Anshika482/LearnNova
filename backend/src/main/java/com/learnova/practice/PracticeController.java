package com.learnova.practice;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.learnova.analytics.MasteryCalculator;
import com.learnova.common.ApiException;
import com.learnova.entity.*;
import com.learnova.repository.*;
import com.learnova.security.SecurityUtils;
import jakarta.validation.constraints.NotNull;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.*;

@RestController
@RequestMapping("/api/practice")
@Transactional(readOnly = true)
public class PracticeController {
    private final StudentTopicMasteryRepository masteryRepository;
    private final QuestionRepository questionRepository;
    private final CourseRepository courseRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final PracticeSessionRepository practiceRepository;
    private final SecurityUtils securityUtils;
    private final ObjectMapper objectMapper;

    public PracticeController(StudentTopicMasteryRepository masteryRepository,
                              QuestionRepository questionRepository,
                              CourseRepository courseRepository,
                              EnrollmentRepository enrollmentRepository,
                              PracticeSessionRepository practiceRepository,
                              SecurityUtils securityUtils,
                              ObjectMapper objectMapper) {
        this.masteryRepository = masteryRepository;
        this.questionRepository = questionRepository;
        this.courseRepository = courseRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.practiceRepository = practiceRepository;
        this.securityUtils = securityUtils;
        this.objectMapper = objectMapper;
    }

    public record RecommendationDto(
            Long courseId, String courseTitle, String topicName,
            BigDecimal masteryScore, MasteryLevel masteryLevel,
            int availableQuestions, String reason, String suggestedDifficulty
    ) {}

    public record StartPracticeRequest(@NotNull Long courseId, @NotNull String topicName, Integer questionCount) {}
    public record SubmitPracticeRequest(Map<Long, String> answers) {}

    @GetMapping("/recommendations")
    public List<RecommendationDto> recommendations() {
        User student = securityUtils.requireRole(Role.STUDENT);
        List<StudentTopicMastery> masteries = masteryRepository.findByStudentIdOrderByMasteryScoreAsc(student.getId());
        List<RecommendationDto> recs = new ArrayList<>();

        for (StudentTopicMastery m : masteries) {
            if (m.getMasteryLevel() == MasteryLevel.MASTERED) continue;
            List<Question> pool = questionRepository.findByCourseIdAndTopicNameIgnoreCaseAndReviewStatusAndArchivedFalse(
                    m.getCourse().getId(), m.getTopicName(), QuestionReviewStatus.APPROVED);
            long objectiveCount = pool.stream().filter(q -> q.getQuestionType() != QuestionType.SHORT_ANSWER).count();
            if (objectiveCount == 0) continue;

            String reason;
            String diff;
            if (m.getMasteryLevel() == MasteryLevel.NEEDS_PRACTICE) {
                reason = String.format("Your recent results show %s at %.0f%% accuracy. A targeted practice set can reinforce core fundamentals.",
                        m.getTopicName(), m.getMasteryScore().doubleValue());
                diff = "BEGINNER";
            } else if (m.getMasteryLevel() == MasteryLevel.DEVELOPING) {
                reason = String.format("You're developing mastery in %s (%.0f%%). Practice a few more questions to reach Proficient.",
                        m.getTopicName(), m.getMasteryScore().doubleValue());
                diff = "INTERMEDIATE";
            } else {
                reason = String.format("Try a quick session on %s to build enough data for a reliable mastery score.", m.getTopicName());
                diff = "INTERMEDIATE";
            }

            recs.add(new RecommendationDto(
                    m.getCourse().getId(), m.getCourse().getTitle(), m.getTopicName(),
                    m.getMasteryScore(), m.getMasteryLevel(), (int) objectiveCount, reason, diff
            ));
        }
        return recs;
    }

    @PostMapping("/sessions")
    @Transactional
    public Map<String, Object> startSession(@RequestBody StartPracticeRequest req) {
        User student = securityUtils.requireRole(Role.STUDENT);
        Course course = courseRepository.findById(req.courseId())
                .orElseThrow(() -> ApiException.notFound("Course not found."));
        if (course.isDemo() != student.isDemo()) {
            throw ApiException.forbidden("DEMO_ISOLATION", "Demo and non-demo resources are isolated.");
        }
        if (!enrollmentRepository.existsByCourseIdAndStudentId(course.getId(), student.getId())) {
            throw ApiException.forbidden("NOT_ENROLLED", "Enroll in this course to practice its topics.");
        }

        List<Question> pool = questionRepository.findByCourseIdAndTopicNameIgnoreCaseAndReviewStatusAndArchivedFalse(
                        course.getId(), req.topicName().trim(), QuestionReviewStatus.APPROVED).stream()
                .filter(q -> q.getQuestionType() != QuestionType.SHORT_ANSWER)
                .toList();
        if (pool.isEmpty()) {
            throw ApiException.badRequest("NO_PRACTICE_QUESTIONS", "No approved practice questions are available for this topic yet.");
        }
        int take = Math.min(pool.size(), req.questionCount() != null ? Math.max(1, Math.min(10, req.questionCount())) : 5);
        List<Question> selected = pool.subList(0, take);

        PracticeSession session = new PracticeSession();
        session.setStudent(student);
        session.setCourse(course);
        session.setTopicName(req.topicName().trim());
        session.setReason("Targeted practice for " + req.topicName().trim());
        session.setStatus("IN_PROGRESS");
        session.setTotalQuestions(selected.size());
        session.setDemo(student.isDemo());
        try {
            session.setQuestionIdsJson(objectMapper.writeValueAsString(selected.stream().map(Question::getId).toList()));
        } catch (Exception e) {
            session.setQuestionIdsJson("[]");
        }
        session = practiceRepository.save(session);

        List<Map<String, Object>> qDtos = selected.stream().map(q -> Map.<String, Object>of(
                "id", q.getId(),
                "questionText", q.getQuestionText(),
                "questionType", q.getQuestionType().name(),
                "difficulty", q.getDifficulty().name(),
                "topicName", q.getTopicName(),
                "options", q.getOptions().stream().map(o -> Map.of("key", o.getOptionKey(), "text", o.getOptionText())).toList()
        )).toList();

        return Map.of(
                "sessionId", session.getId(),
                "courseTitle", course.getTitle(),
                "topicName", session.getTopicName(),
                "totalQuestions", session.getTotalQuestions(),
                "questions", qDtos
        );
    }

    @PostMapping("/sessions/{id}/submit")
    @Transactional
    public Map<String, Object> submitSession(@PathVariable Long id, @RequestBody SubmitPracticeRequest req) {
        User student = securityUtils.requireRole(Role.STUDENT);
        PracticeSession session = practiceRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Practice session not found."));
        if (!session.getStudent().getId().equals(student.getId())) {
            throw ApiException.forbidden("FORBIDDEN", "Access denied.");
        }
        if ("COMPLETED".equals(session.getStatus())) {
            throw ApiException.conflict("ALREADY_COMPLETED", "This practice session has already been submitted.");
        }

        List<Long> qIds = parseIds(session.getQuestionIdsJson());
        List<Question> qs = questionRepository.findAllById(qIds);
        int correct = 0;
        List<Map<String, Object>> review = new ArrayList<>();

        for (Question q : qs) {
            String ans = req.answers() != null ? req.answers().get(q.getId()) : null;
            boolean right = ans != null && ans.trim().equalsIgnoreCase(q.getCorrectAnswer().trim());
            if (right) correct++;
            review.add(Map.of(
                    "questionId", q.getId(),
                    "questionText", q.getQuestionText(),
                    "studentAnswer", ans == null ? "" : ans,
                    "correctAnswer", q.getCorrectAnswer(),
                    "isCorrect", right,
                    "explanation", q.getExplanation() == null ? "" : q.getExplanation()
            ));
        }

        BigDecimal pct = MasteryCalculator.computeScore(correct, qs.size());
        session.setCorrectCount(correct);
        session.setScorePercentage(pct);
        session.setStatus("COMPLETED");
        session.setCompletedAt(Instant.now());
        try {
            session.setAnswersJson(objectMapper.writeValueAsString(req.answers() == null ? Map.of() : req.answers()));
        } catch (Exception ignored) {}
        practiceRepository.save(session);

        // Update mastery with practice completion
        StudentTopicMastery m = masteryRepository
                .findByStudentIdAndCourseIdAndTopicNameIgnoreCase(student.getId(), session.getCourse().getId(), session.getTopicName())
                .orElseGet(() -> {
                    StudentTopicMastery nm = new StudentTopicMastery();
                    nm.setStudent(student);
                    nm.setCourse(session.getCourse());
                    nm.setTopicName(session.getTopicName());
                    return nm;
                });
        m.setTotalAnswered(m.getTotalAnswered() + qs.size());
        m.setCorrectCount(m.getCorrectCount() + correct);
        BigDecimal newScore = MasteryCalculator.computeScore(m.getCorrectCount(), m.getTotalAnswered());
        m.setMasteryScore(newScore);
        m.setMasteryLevel(MasteryCalculator.classify(newScore, m.getTotalAnswered()));
        m.setLastAssessedAt(Instant.now());
        masteryRepository.save(m);

        return Map.of(
                "sessionId", session.getId(),
                "correctCount", correct,
                "totalQuestions", qs.size(),
                "scorePercentage", pct,
                "updatedMasteryScore", newScore,
                "updatedMasteryLevel", m.getMasteryLevel().name(),
                "review", review
        );
    }

    @GetMapping("/history")
    public List<Map<String, Object>> history() {
        User student = securityUtils.requireRole(Role.STUDENT);
        return practiceRepository.findByStudentIdOrderByCreatedAtDesc(student.getId()).stream()
                .map(p -> Map.<String, Object>of(
                        "id", p.getId(),
                        "courseId", p.getCourse().getId(),
                        "courseTitle", p.getCourse().getTitle(),
                        "topicName", p.getTopicName(),
                        "status", p.getStatus(),
                        "totalQuestions", p.getTotalQuestions(),
                        "correctCount", p.getCorrectCount(),
                        "scorePercentage", p.getScorePercentage(),
                        "createdAt", p.getCreatedAt(),
                        "completedAt", p.getCompletedAt() == null ? "" : p.getCompletedAt()
                )).toList();
    }

    private List<Long> parseIds(String json) {
        try {
            return objectMapper.readValue(json, new TypeReference<>() {});
        } catch (Exception e) { return List.of(); }
    }
}
