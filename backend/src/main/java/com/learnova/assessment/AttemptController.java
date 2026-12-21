package com.learnova.assessment;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.learnova.analytics.MasteryCalculator;
import com.learnova.common.ApiException;
import com.learnova.common.AuditService;
import com.learnova.entity.*;
import com.learnova.notification.NotificationService;
import com.learnova.repository.*;
import com.learnova.security.SecurityUtils;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Duration;
import java.time.Instant;
import java.util.*;

@RestController
@RequestMapping("/api")
public class AttemptController {
    private final AssessmentRepository assessmentRepository;
    private final AssessmentAttemptRepository attemptRepository;
    private final AttemptAnswerRepository answerRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final StudentTopicMasteryRepository masteryRepository;
    private final NotificationService notificationService;
    private final AuditService auditService;
    private final SecurityUtils securityUtils;
    private final ObjectMapper objectMapper;

    public AttemptController(AssessmentRepository assessmentRepository,
                             AssessmentAttemptRepository attemptRepository,
                             AttemptAnswerRepository answerRepository,
                             EnrollmentRepository enrollmentRepository,
                             StudentTopicMasteryRepository masteryRepository,
                             NotificationService notificationService,
                             AuditService auditService,
                             SecurityUtils securityUtils,
                             ObjectMapper objectMapper) {
        this.assessmentRepository = assessmentRepository;
        this.attemptRepository = attemptRepository;
        this.answerRepository = answerRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.masteryRepository = masteryRepository;
        this.notificationService = notificationService;
        this.auditService = auditService;
        this.securityUtils = securityUtils;
        this.objectMapper = objectMapper;
    }

    public record StudentQuestionDto(
            Long assessmentQuestionId,
            String questionText,
            QuestionType questionType,
            DifficultyLevel difficulty,
            String topic,
            BigDecimal marks,
            List<Map<String, String>> options,
            String savedAnswer
    ) {}

    public record ActiveAttemptDto(
            Long attemptId,
            Long assessmentId,
            String assessmentTitle,
            String courseTitle,
            AttemptStatus status,
            Instant startedAt,
            Instant expiresAt,
            long remainingSeconds,
            BigDecimal totalMarks,
            List<StudentQuestionDto> questions
    ) {}

    public record SaveAnswersRequest(Map<Long, String> answers) {}

    public record TopicBreakdownDto(String topic, int total, int correct, double accuracy) {}

    public record ResultQuestionDto(
            Long assessmentQuestionId, String questionText, QuestionType questionType,
            String topic, BigDecimal marks, String studentAnswer, String correctAnswer,
            Boolean isCorrect, BigDecimal marksAwarded, String gradedStatus,
            String explanation, String instructorFeedback, List<Map<String, String>> options,
            List<Map<String, Object>> sources
    ) {}

    public record AttemptResultDto(
            Long attemptId, Long assessmentId, String assessmentTitle, Long courseId, String courseTitle,
            String studentName, AttemptStatus status, boolean resultsVisible, boolean explanationsVisible,
            BigDecimal score, BigDecimal totalMarks, BigDecimal percentage, boolean passed,
            int timeTakenSeconds, int correctCount, int incorrectCount, int unansweredCount,
            int pendingManualCount, Instant startedAt, Instant submittedAt,
            List<TopicBreakdownDto> topicBreakdown, List<ResultQuestionDto> questions
    ) {}

    public record ManualGradeRequest(@NotNull Long answerId, @NotNull BigDecimal marksAwarded, String feedback) {}

    @PostMapping("/assessments/{assessmentId}/start")
    @Transactional
    public ActiveAttemptDto start(@PathVariable Long assessmentId) {
        User student = securityUtils.requireRole(Role.STUDENT);
        Assessment assessment = assessmentRepository.findById(assessmentId)
                .orElseThrow(() -> ApiException.notFound("Assessment not found."));
        if (assessment.isDemo() != student.isDemo()) {
            throw ApiException.forbidden("DEMO_ISOLATION", "Demo and non-demo assessments are isolated.");
        }
        if (assessment.getStatus() != AssessmentStatus.PUBLISHED) {
            throw ApiException.badRequest("ASSESSMENT_UNAVAILABLE", "This assessment is not currently open.");
        }
        if (!enrollmentRepository.existsByCourseIdAndStudentId(assessment.getCourse().getId(), student.getId())) {
            throw ApiException.forbidden("NOT_ENROLLED", "You must enroll in the course before attempting this assessment.");
        }
        Instant now = Instant.now();
        if (assessment.getAvailableFrom() != null && now.isBefore(assessment.getAvailableFrom())) {
            throw ApiException.badRequest("NOT_STARTED_YET", "This assessment is not open yet.");
        }
        if (assessment.getAvailableUntil() != null && now.isAfter(assessment.getAvailableUntil())) {
            throw ApiException.badRequest("ASSESSMENT_CLOSED", "The availability window for this assessment has ended.");
        }

        // Resume existing active attempt (server-authoritative timer!)
        var existing = attemptRepository.findFirstByAssessmentIdAndStudentIdAndStatus(
                assessmentId, student.getId(), AttemptStatus.IN_PROGRESS);
        if (existing.isPresent()) {
            AssessmentAttempt att = existing.get();
            if (now.isAfter(att.getExpiresAt())) {
                finalizeAttempt(att, AttemptStatus.EXPIRED_SUBMITTED);
                throw ApiException.badRequest("ATTEMPT_EXPIRED", "Your previous attempt expired and was automatically submitted.");
            }
            return buildActiveDto(att);
        }

        int used = attemptRepository.countByAssessmentIdAndStudentId(assessmentId, student.getId());
        if (used >= assessment.getMaxAttempts()) {
            throw ApiException.badRequest("MAX_ATTEMPTS_REACHED", "You have reached the maximum number of attempts for this assessment.");
        }

        List<AssessmentQuestion> qs = new ArrayList<>(assessment.getQuestions());
        if (qs.isEmpty()) {
            throw ApiException.badRequest("NO_QUESTIONS", "This assessment has no questions.");
        }
        List<Long> qOrder = new ArrayList<>(qs.stream().map(AssessmentQuestion::getId).toList());
        if (assessment.isShuffleQuestions()) {
            Collections.shuffle(qOrder);
        }

        Map<String, List<String>> optionOrders = new LinkedHashMap<>();
        for (AssessmentQuestion aq : qs) {
            List<Map<String, String>> opts = parseOptions(aq.getSnapshotOptionsJson());
            List<String> keys = new ArrayList<>(opts.stream().map(o -> o.get("key")).toList());
            if (assessment.isShuffleOptions() && aq.getSnapshotType() == QuestionType.MULTIPLE_CHOICE) {
                Collections.shuffle(keys);
            }
            optionOrders.put(String.valueOf(aq.getId()), keys);
        }

        AssessmentAttempt att = new AssessmentAttempt();
        att.setAssessment(assessment);
        att.setStudent(student);
        att.setAttemptNumber(used + 1);
        att.setStatus(AttemptStatus.IN_PROGRESS);
        att.setStartedAt(now);
        att.setExpiresAt(now.plus(Duration.ofMinutes(assessment.getDurationMinutes())));
        att.setTotalMarks(assessment.getTotalMarks());
        att.setDemo(student.isDemo());
        try {
            att.setQuestionOrderJson(objectMapper.writeValueAsString(qOrder));
            att.setOptionOrderJson(objectMapper.writeValueAsString(optionOrders));
        } catch (Exception ignored) {}
        att = attemptRepository.save(att);

        for (AssessmentQuestion aq : qs) {
            AttemptAnswer aa = new AttemptAnswer();
            aa.setAttempt(att);
            aa.setAssessmentQuestion(aq);
            aa.setGradedStatus("UNANSWERED");
            answerRepository.save(aa);
        }
        auditService.log(student, "ATTEMPT_STARTED", "AssessmentAttempt", att.getId(),
                "Started attempt #" + att.getAttemptNumber() + " for " + assessment.getTitle());
        return buildActiveDto(att);
    }

    @GetMapping("/attempts/{attemptId}")
    @Transactional
    public ActiveAttemptDto getActive(@PathVariable Long attemptId) {
        User student = securityUtils.requireRole(Role.STUDENT);
        AssessmentAttempt att = requireOwnedAttempt(attemptId, student);
        if (att.getStatus() == AttemptStatus.IN_PROGRESS && Instant.now().isAfter(att.getExpiresAt())) {
            finalizeAttempt(att, AttemptStatus.EXPIRED_SUBMITTED);
        }
        return buildActiveDto(att);
    }

    @PutMapping("/attempts/{attemptId}/answers")
    @Transactional
    public Map<String, Object> saveAnswers(@PathVariable Long attemptId, @RequestBody SaveAnswersRequest req) {
        User student = securityUtils.requireRole(Role.STUDENT);
        AssessmentAttempt att = requireOwnedAttempt(attemptId, student);
        if (att.getStatus() != AttemptStatus.IN_PROGRESS) {
            throw ApiException.conflict("ATTEMPT_LOCKED", "This attempt has already been submitted.");
        }
        if (Instant.now().isAfter(att.getExpiresAt())) {
            finalizeAttempt(att, AttemptStatus.EXPIRED_SUBMITTED);
            throw ApiException.badRequest("ATTEMPT_EXPIRED", "Time has expired; your attempt was submitted automatically.");
        }

        if (req.answers() != null) {
            for (var entry : req.answers().entrySet()) {
                Long aqId = entry.getKey();
                String answerVal = entry.getValue();
                AttemptAnswer aa = answerRepository.findByAttemptIdAndAssessmentQuestionId(attemptId, aqId)
                        .orElseThrow(() -> ApiException.badRequest("INVALID_QUESTION", "Question does not belong to this attempt."));
                // Validate objective answer key
                AssessmentQuestion aq = aa.getAssessmentQuestion();
                if (answerVal != null && !answerVal.isBlank()) {
                    if (aq.getSnapshotType() == QuestionType.MULTIPLE_CHOICE || aq.getSnapshotType() == QuestionType.TRUE_FALSE) {
                        Set<String> validKeys = new HashSet<>();
                        for (var opt : parseOptions(aq.getSnapshotOptionsJson())) {
                            validKeys.add(opt.get("key").toUpperCase());
                        }
                        if (!validKeys.isEmpty() && !validKeys.contains(answerVal.trim().toUpperCase())) {
                            throw ApiException.badRequest("INVALID_OPTION", "Submitted option is not valid for question #" + aqId);
                        }
                    }
                    aa.setAnswerText(answerVal.trim());
                } else {
                    aa.setAnswerText(null);
                }
                answerRepository.save(aa);
            }
        }
        long remaining = Math.max(0, Duration.between(Instant.now(), att.getExpiresAt()).getSeconds());
        return Map.of("saved", true, "savedAt", Instant.now(), "remainingSeconds", remaining);
    }

    @PostMapping("/attempts/{attemptId}/submit")
    @Transactional
    public AttemptResultDto submit(@PathVariable Long attemptId, @RequestBody(required = false) SaveAnswersRequest finalAnswers) {
        User student = securityUtils.requireRole(Role.STUDENT);
        AssessmentAttempt att = requireOwnedAttempt(attemptId, student);
        if (att.getStatus() != AttemptStatus.IN_PROGRESS) {
            throw ApiException.conflict("ALREADY_SUBMITTED", "This attempt has already been submitted.");
        }

        boolean expired = Instant.now().isAfter(att.getExpiresAt());
        if (!expired && finalAnswers != null && finalAnswers.answers() != null) {
            for (var entry : finalAnswers.answers().entrySet()) {
                answerRepository.findByAttemptIdAndAssessmentQuestionId(attemptId, entry.getKey()).ifPresent(aa -> {
                    aa.setAnswerText(entry.getValue() == null || entry.getValue().isBlank() ? null : entry.getValue().trim());
                    answerRepository.save(aa);
                });
            }
        }

        att = finalizeAttempt(att, expired ? AttemptStatus.EXPIRED_SUBMITTED : AttemptStatus.SUBMITTED);
        return buildResultDto(att, student);
    }

    @GetMapping("/attempts/{attemptId}/results")
    @Transactional(readOnly = true)
    public AttemptResultDto getResults(@PathVariable Long attemptId) {
        User user = securityUtils.requireActiveUser();
        AssessmentAttempt att = attemptRepository.findById(attemptId)
                .orElseThrow(() -> ApiException.notFound("Attempt not found."));
        boolean isOwner = att.getStudent().getId().equals(user.getId());
        boolean isInstructorOwner = att.getAssessment().getInstructor().getId().equals(user.getId());
        if (!isOwner && !isInstructorOwner) {
            throw ApiException.forbidden("FORBIDDEN", "You do not have permission to view these results.");
        }
        if (att.getStatus() == AttemptStatus.IN_PROGRESS) {
            throw ApiException.badRequest("IN_PROGRESS", "Submit the assessment before viewing results.");
        }
        return buildResultDto(att, user);
    }

    @GetMapping("/attempts/mine")
    @Transactional(readOnly = true)
    public List<AttemptResultDto> myAttempts() {
        User student = securityUtils.requireRole(Role.STUDENT);
        return attemptRepository.findByStudentIdOrderByStartedAtDesc(student.getId()).stream()
                .filter(a -> a.getStatus() != AttemptStatus.IN_PROGRESS)
                .map(a -> buildResultDto(a, student))
                .toList();
    }

    @GetMapping("/assessments/{assessmentId}/attempts")
    @Transactional(readOnly = true)
    public List<AttemptResultDto> listAssessmentAttempts(@PathVariable Long assessmentId) {
        User instructor = securityUtils.requireRole(Role.INSTRUCTOR);
        Assessment a = assessmentRepository.findById(assessmentId)
                .orElseThrow(() -> ApiException.notFound("Assessment not found."));
        if (!a.getInstructor().getId().equals(instructor.getId())) {
            throw ApiException.forbidden("FORBIDDEN", "Access denied.");
        }
        return attemptRepository.findByAssessmentIdOrderByStartedAtDesc(assessmentId).stream()
                .filter(att -> att.getStatus() != AttemptStatus.IN_PROGRESS)
                .map(att -> buildResultDto(att, instructor))
                .toList();
    }

    @PostMapping("/attempts/{attemptId}/grade")
    @Transactional
    public AttemptResultDto manualGrade(@PathVariable Long attemptId, @Valid @RequestBody ManualGradeRequest req) {
        User instructor = securityUtils.requireRole(Role.INSTRUCTOR);
        AssessmentAttempt att = attemptRepository.findById(attemptId)
                .orElseThrow(() -> ApiException.notFound("Attempt not found."));
        if (!att.getAssessment().getInstructor().getId().equals(instructor.getId())) {
            throw ApiException.forbidden("FORBIDDEN", "Access denied.");
        }
        AttemptAnswer aa = answerRepository.findById(req.answerId())
                .orElseThrow(() -> ApiException.notFound("Answer not found."));
        if (!aa.getAttempt().getId().equals(attemptId)) {
            throw ApiException.badRequest("INVALID_ANSWER", "Answer does not belong to this attempt.");
        }
        BigDecimal maxMarks = aa.getAssessmentQuestion().getMarks();
        BigDecimal awarded = req.marksAwarded().max(BigDecimal.ZERO).min(maxMarks);
        aa.setMarksAwarded(awarded);
        aa.setCorrect(awarded.compareTo(maxMarks.multiply(new BigDecimal("0.5"))) >= 0);
        aa.setGradedStatus("MANUALLY_GRADED");
        aa.setInstructorFeedback(req.feedback());
        answerRepository.save(aa);

        recomputeAttemptTotalsAndMastery(att);
        return buildResultDto(att, instructor);
    }

    private AssessmentAttempt finalizeAttempt(AssessmentAttempt att, AttemptStatus initialStatus) {
        Instant now = Instant.now();
        att.setSubmittedAt(now);
        long taken = Math.max(1, Duration.between(att.getStartedAt(), now).getSeconds());
        long cap = Duration.ofMinutes(att.getAssessment().getDurationMinutes()).getSeconds();
        att.setTimeTakenSeconds((int) Math.min(taken, cap));

        List<AttemptAnswer> answers = answerRepository.findByAttemptId(att.getId());
        int pendingManual = 0;
        for (AttemptAnswer aa : answers) {
            AssessmentQuestion aq = aa.getAssessmentQuestion();
            String ans = aa.getAnswerText();
            if (ans == null || ans.isBlank()) {
                aa.setCorrect(false);
                aa.setMarksAwarded(BigDecimal.ZERO);
                aa.setGradedStatus("UNANSWERED");
            } else if (aq.getSnapshotType() == QuestionType.SHORT_ANSWER) {
                aa.setCorrect(null);
                aa.setMarksAwarded(BigDecimal.ZERO);
                aa.setGradedStatus("PENDING_MANUAL");
                pendingManual++;
            } else {
                boolean right = ans.trim().equalsIgnoreCase(aq.getSnapshotCorrectAnswer().trim());
                aa.setCorrect(right);
                aa.setMarksAwarded(right ? aq.getMarks() : BigDecimal.ZERO);
                aa.setGradedStatus("AUTO_GRADED");
            }
            answerRepository.save(aa);
        }

        att.setStatus(pendingManual > 0 ? AttemptStatus.PENDING_GRADING :
                (initialStatus == AttemptStatus.EXPIRED_SUBMITTED ? AttemptStatus.EXPIRED_SUBMITTED : AttemptStatus.GRADED));
        recomputeAttemptTotalsAndMastery(att);

        notificationService.send(att.getStudent(), "Assessment Submitted",
                "Your attempt for \"" + att.getAssessment().getTitle() + "\" has been recorded.",
                "RESULTS_READY", "/student/results/" + att.getId());
        notificationService.send(att.getAssessment().getInstructor(), "New Assessment Submission",
                att.getStudent().getFullName() + " submitted \"" + att.getAssessment().getTitle() + "\".",
                "SUBMISSION", "/instructor/assessments");
        auditService.log(att.getStudent(), "ATTEMPT_SUBMITTED", "AssessmentAttempt", att.getId(),
                "Submitted " + att.getAssessment().getTitle() + " score=" + att.getScore() + "/" + att.getTotalMarks());
        return att;
    }

    private void recomputeAttemptTotalsAndMastery(AssessmentAttempt att) {
        List<AttemptAnswer> answers = answerRepository.findByAttemptId(att.getId());
        BigDecimal score = BigDecimal.ZERO;
        int correct = 0, incorrect = 0, unanswered = 0, pending = 0;
        Map<String, int[]> topicCounts = new LinkedHashMap<>();

        for (AttemptAnswer aa : answers) {
            score = score.add(aa.getMarksAwarded() != null ? aa.getMarksAwarded() : BigDecimal.ZERO);
            String topic = aa.getAssessmentQuestion().getSnapshotTopic();
            topicCounts.putIfAbsent(topic, new int[2]); // [total, correct]
            if ("UNANSWERED".equals(aa.getGradedStatus())) {
                unanswered++;
                topicCounts.get(topic)[0]++;
            } else if ("PENDING_MANUAL".equals(aa.getGradedStatus())) {
                pending++;
            } else if (Boolean.TRUE.equals(aa.getCorrect())) {
                correct++;
                topicCounts.get(topic)[0]++;
                topicCounts.get(topic)[1]++;
            } else {
                incorrect++;
                topicCounts.get(topic)[0]++;
            }
        }

        att.setScore(score);
        att.setCorrectCount(correct);
        att.setIncorrectCount(incorrect);
        att.setUnansweredCount(unanswered);
        att.setPendingManualCount(pending);

        BigDecimal totalMarks = att.getTotalMarks().compareTo(BigDecimal.ZERO) > 0 ? att.getTotalMarks() : BigDecimal.ONE;
        BigDecimal pct = score.multiply(new BigDecimal("100")).divide(totalMarks, 2, RoundingMode.HALF_UP);
        att.setPercentage(pct);
        att.setPassed(pct.compareTo(att.getAssessment().getPassingPercentage()) >= 0);
        if (pending == 0 && att.getStatus() == AttemptStatus.PENDING_GRADING) {
            att.setStatus(AttemptStatus.GRADED);
        }
        attemptRepository.save(att);

        // Update topic mastery from real graded results
        Course course = att.getAssessment().getCourse();
        User student = att.getStudent();
        for (var e : topicCounts.entrySet()) {
            String topic = e.getKey();
            int addTotal = e.getValue()[0];
            int addCorrect = e.getValue()[1];
            if (addTotal == 0) continue;

            StudentTopicMastery m = masteryRepository
                    .findByStudentIdAndCourseIdAndTopicNameIgnoreCase(student.getId(), course.getId(), topic)
                    .orElseGet(() -> {
                        StudentTopicMastery nm = new StudentTopicMastery();
                        nm.setStudent(student);
                        nm.setCourse(course);
                        nm.setTopicName(topic);
                        return nm;
                    });
            m.setTotalAnswered(m.getTotalAnswered() + addTotal);
            m.setCorrectCount(m.getCorrectCount() + addCorrect);
            BigDecimal mScore = MasteryCalculator.computeScore(m.getCorrectCount(), m.getTotalAnswered());
            m.setMasteryScore(mScore);
            m.setMasteryLevel(MasteryCalculator.classify(mScore, m.getTotalAnswered()));
            m.setLastAssessedAt(Instant.now());
            masteryRepository.save(m);
        }
    }

    private ActiveAttemptDto buildActiveDto(AssessmentAttempt att) {
        List<Long> order = parseLongList(att.getQuestionOrderJson());
        Map<String, List<String>> optionOrder = parseOptionOrder(att.getOptionOrderJson());
        Map<Long, AssessmentQuestion> qMap = new HashMap<>();
        att.getAssessment().getQuestions().forEach(q -> qMap.put(q.getId(), q));
        Map<Long, String> savedMap = new HashMap<>();
        answerRepository.findByAttemptId(att.getId()).forEach(aa ->
                savedMap.put(aa.getAssessmentQuestion().getId(), aa.getAnswerText()));

        if (order.isEmpty()) {
            order = att.getAssessment().getQuestions().stream().map(AssessmentQuestion::getId).toList();
        }
        List<StudentQuestionDto> qDtos = new ArrayList<>();
        for (Long aqId : order) {
            AssessmentQuestion aq = qMap.get(aqId);
            if (aq == null) continue;
            List<Map<String, String>> rawOpts = parseOptions(aq.getSnapshotOptionsJson());
            List<String> keysOrder = optionOrder.get(String.valueOf(aqId));
            List<Map<String, String>> orderedOpts = rawOpts;
            if (keysOrder != null && !keysOrder.isEmpty()) {
                Map<String, Map<String, String>> byKey = new HashMap<>();
                rawOpts.forEach(o -> byKey.put(o.get("key"), o));
                orderedOpts = keysOrder.stream().map(byKey::get).filter(Objects::nonNull).toList();
            }
            qDtos.add(new StudentQuestionDto(
                    aq.getId(), aq.getSnapshotText(), aq.getSnapshotType(),
                    aq.getSnapshotDifficulty(), aq.getSnapshotTopic(), aq.getMarks(),
                    orderedOpts, savedMap.get(aq.getId())
            ));
        }

        long remaining = Math.max(0, Duration.between(Instant.now(), att.getExpiresAt()).getSeconds());
        return new ActiveAttemptDto(
                att.getId(), att.getAssessment().getId(), att.getAssessment().getTitle(),
                att.getAssessment().getCourse().getTitle(), att.getStatus(),
                att.getStartedAt(), att.getExpiresAt(), remaining, att.getTotalMarks(), qDtos
        );
    }

    private AttemptResultDto buildResultDto(AssessmentAttempt att, User viewer) {
        boolean isInstructor = viewer.getRole() == Role.INSTRUCTOR;
        boolean resultsVisible = isInstructor || !"HIDE_UNTIL_CLOSED".equalsIgnoreCase(att.getAssessment().getResultVisibility())
                || att.getAssessment().getStatus() == AssessmentStatus.CLOSED;
        boolean explanationsVisible = isInstructor
                || "AFTER_SUBMIT".equalsIgnoreCase(att.getAssessment().getExplanationVisibility())
                || ("AFTER_CLOSE".equalsIgnoreCase(att.getAssessment().getExplanationVisibility())
                    && att.getAssessment().getStatus() == AssessmentStatus.CLOSED);

        List<AttemptAnswer> answers = answerRepository.findByAttemptId(att.getId());
        Map<String, int[]> topicMap = new LinkedHashMap<>();
        List<ResultQuestionDto> rqList = new ArrayList<>();

        for (AttemptAnswer aa : answers) {
            AssessmentQuestion aq = aa.getAssessmentQuestion();
            String t = aq.getSnapshotTopic();
            topicMap.putIfAbsent(t, new int[2]);
            if (!"PENDING_MANUAL".equals(aa.getGradedStatus())) {
                topicMap.get(t)[0]++;
                if (Boolean.TRUE.equals(aa.getCorrect())) topicMap.get(t)[1]++;
            }
            if (resultsVisible) {
                rqList.add(new ResultQuestionDto(
                        aq.getId(), aq.getSnapshotText(), aq.getSnapshotType(),
                        t, aq.getMarks(), aa.getAnswerText(),
                        explanationsVisible ? aq.getSnapshotCorrectAnswer() : null,
                        aa.getCorrect(), aa.getMarksAwarded(), aa.getGradedStatus(),
                        explanationsVisible ? aq.getSnapshotExplanation() : null,
                        aa.getInstructorFeedback(),
                        parseOptions(aq.getSnapshotOptionsJson()),
                        explanationsVisible ? parseGenericList(aq.getSnapshotSourceJson()) : List.of()
                ));
            }
        }

        List<TopicBreakdownDto> breakdown = topicMap.entrySet().stream()
                .map(e -> new TopicBreakdownDto(e.getKey(), e.getValue()[0], e.getValue()[1],
                        e.getValue()[0] == 0 ? 0.0 : Math.round((e.getValue()[1] * 1000.0) / e.getValue()[0]) / 10.0))
                .toList();

        return new AttemptResultDto(
                att.getId(), att.getAssessment().getId(), att.getAssessment().getTitle(),
                att.getAssessment().getCourse().getId(), att.getAssessment().getCourse().getTitle(),
                att.getStudent().getFullName(), att.getStatus(), resultsVisible, explanationsVisible,
                resultsVisible ? att.getScore() : null,
                att.getTotalMarks(),
                resultsVisible ? att.getPercentage() : null,
                resultsVisible && att.isPassed(),
                att.getTimeTakenSeconds(),
                resultsVisible ? att.getCorrectCount() : 0,
                resultsVisible ? att.getIncorrectCount() : 0,
                resultsVisible ? att.getUnansweredCount() : 0,
                att.getPendingManualCount(),
                att.getStartedAt(), att.getSubmittedAt(),
                resultsVisible ? breakdown : List.of(),
                rqList
        );
    }

    private AssessmentAttempt requireOwnedAttempt(Long attemptId, User student) {
        AssessmentAttempt att = attemptRepository.findById(attemptId)
                .orElseThrow(() -> ApiException.notFound("Attempt not found."));
        if (!att.getStudent().getId().equals(student.getId())) {
            throw ApiException.forbidden("FORBIDDEN", "You can only access your own assessment attempts.");
        }
        return att;
    }

    private List<Map<String, String>> parseOptions(String json) {
        try {
            if (json == null || json.isBlank()) return List.of();
            return objectMapper.readValue(json, new TypeReference<>() {});
        } catch (Exception e) { return List.of(); }
    }

    private List<Map<String, Object>> parseGenericList(String json) {
        try {
            if (json == null || json.isBlank()) return List.of();
            return objectMapper.readValue(json, new TypeReference<>() {});
        } catch (Exception e) { return List.of(); }
    }

    private List<Long> parseLongList(String json) {
        try {
            if (json == null || json.isBlank()) return List.of();
            return objectMapper.readValue(json, new TypeReference<>() {});
        } catch (Exception e) { return List.of(); }
    }

    private Map<String, List<String>> parseOptionOrder(String json) {
        try {
            if (json == null || json.isBlank()) return Map.of();
            return objectMapper.readValue(json, new TypeReference<>() {});
        } catch (Exception e) { return Map.of(); }
    }
}
