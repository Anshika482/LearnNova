package com.learnova.ai;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.learnova.common.ApiException;
import com.learnova.common.AuditService;
import com.learnova.config.AppProperties;
import com.learnova.entity.*;
import com.learnova.question.QuestionDto;
import com.learnova.repository.*;
import com.learnova.security.SecurityUtils;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.*;

@RestController
@RequestMapping("/api/ai")
@Transactional(readOnly = true)
public class AiQuizController {
    private final AiQuizProvider aiProvider;
    private final SourceEvidenceVerifier evidenceVerifier;
    private final CourseRepository courseRepository;
    private final StudyMaterialRepository materialRepository;
    private final DocumentSectionRepository sectionRepository;
    private final AiGenerationJobRepository jobRepository;
    private final QuestionRepository questionRepository;
    private final TopicRepository topicRepository;
    private final SecurityUtils securityUtils;
    private final AuditService auditService;
    private final AppProperties props;
    private final ObjectMapper objectMapper;

    public AiQuizController(AiQuizProvider aiProvider,
                            SourceEvidenceVerifier evidenceVerifier,
                            CourseRepository courseRepository,
                            StudyMaterialRepository materialRepository,
                            DocumentSectionRepository sectionRepository,
                            AiGenerationJobRepository jobRepository,
                            QuestionRepository questionRepository,
                            TopicRepository topicRepository,
                            SecurityUtils securityUtils,
                            AuditService auditService,
                            AppProperties props,
                            ObjectMapper objectMapper) {
        this.aiProvider = aiProvider;
        this.evidenceVerifier = evidenceVerifier;
        this.courseRepository = courseRepository;
        this.materialRepository = materialRepository;
        this.sectionRepository = sectionRepository;
        this.jobRepository = jobRepository;
        this.questionRepository = questionRepository;
        this.topicRepository = topicRepository;
        this.securityUtils = securityUtils;
        this.auditService = auditService;
        this.props = props;
        this.objectMapper = objectMapper;
    }

    public record GenerateQuizRequest(
            @NotNull Long courseId,
            @NotEmpty List<Long> materialIds,
            @NotBlank @Size(max = 180) String title,
            @Min(1) @Max(20) int questionCount,
            @NotNull QuestionType questionType,
            @NotNull DifficultyLevel difficulty,
            @Size(max = 140) String topicFocus,
            @DecimalMin("0.5") @DecimalMax("20") BigDecimal marksPerQuestion
    ) {}

    public record AiJobDto(
            Long id, Long courseId, String courseTitle, String title,
            String stage, String status, int progressPercent,
            int requestedCount, int generatedCount, int verifiedCount,
            QuestionType questionType, DifficultyLevel difficulty,
            String topicFocus, String providerName, String errorMessage,
            Instant createdAt, List<QuestionDto> questions
    ) {}

    @PostMapping("/quizzes/generate")
    @Transactional
    public AiJobDto generate(@Valid @RequestBody GenerateQuizRequest req) {
        User instructor = securityUtils.requireRole(Role.INSTRUCTOR);
        Course course = courseRepository.findById(req.courseId())
                .orElseThrow(() -> ApiException.notFound("Course not found."));
        if (!course.getInstructor().getId().equals(instructor.getId())) {
            throw ApiException.forbidden("FORBIDDEN", "You can only generate quizzes for your own courses.");
        }

        long recent = jobRepository.countByInstructorIdAndCreatedAtAfter(instructor.getId(), Instant.now().minus(1, ChronoUnit.HOURS));
        if (recent >= props.getAi().getRequestsPerHour()) {
            throw ApiException.tooManyRequests("AI quiz generation hourly limit reached. Please try again later.");
        }

        List<StudyMaterial> materials = materialRepository.findAllById(req.materialIds());
        if (materials.isEmpty()) {
            throw ApiException.badRequest("NO_MATERIALS", "Select at least one processed study material.");
        }
        for (StudyMaterial m : materials) {
            if (!m.getInstructor().getId().equals(instructor.getId()) || !m.getCourse().getId().equals(course.getId())) {
                throw ApiException.forbidden("FORBIDDEN", "You can only use your own documents from this course.");
            }
            if (m.getProcessingStatus() != ProcessingStatus.READY) {
                throw ApiException.badRequest("MATERIAL_NOT_READY",
                        "Document \"" + m.getOriginalFilename() + "\" is not ready for quiz generation (status: " + m.getProcessingStatus() + ").");
            }
        }

        AiGenerationJob job = new AiGenerationJob();
        job.setCourse(course);
        job.setInstructor(instructor);
        job.setTitle(req.title().trim());
        job.setStage("PREPARING_DOCUMENTS");
        job.setStatus("RUNNING");
        job.setProgressPercent(20);
        job.setRequestedCount(req.questionCount());
        job.setQuestionType(req.questionType());
        job.setDifficulty(req.difficulty());
        job.setTopicFocus(req.topicFocus());
        job.setProviderName(aiProvider.providerName());
        try {
            job.setMaterialIdsJson(objectMapper.writeValueAsString(req.materialIds()));
        } catch (Exception e) {
            job.setMaterialIdsJson(req.materialIds().toString());
        }
        job = jobRepository.save(job);

        try {
            List<DocumentSection> sections = sectionRepository.findByMaterialIdInOrderByMaterialIdAscSectionIndexAsc(req.materialIds());
            Map<Long, String> docNames = new HashMap<>();
            materials.forEach(m -> docNames.put(m.getId(), m.getOriginalFilename()));

            List<AiQuizProvider.SourceSnippet> snippets = sections.stream()
                    .map(s -> new AiQuizProvider.SourceSnippet(
                            s.getMaterial().getId(),
                            docNames.getOrDefault(s.getMaterial().getId(), "Document"),
                            s.getPageNumber(),
                            s.getHeading(),
                            s.getContent()
                    )).toList();

            if (snippets.isEmpty()) {
                throw ApiException.badRequest("NO_EXTRACTED_TEXT", "Selected documents contain no extracted sections.");
            }

            job.setStage("ANALYZING_CONTENT");
            job.setProgressPercent(45);
            job = jobRepository.save(job);

            job.setStage("GENERATING_QUESTIONS");
            job.setProgressPercent(65);
            job = jobRepository.save(job);

            List<AiQuizProvider.GeneratedQuestion> generated = aiProvider.generateQuestions(
                    new AiQuizProvider.GenerationPrompt(
                            course.getTitle(), req.questionCount(), req.questionType(),
                            req.difficulty(), req.topicFocus(), snippets
                    ));

            job.setStage("VALIDATING_QUESTIONS");
            job.setProgressPercent(85);
            job = jobRepository.save(job);

            BigDecimal marks = req.marksPerQuestion() != null ? req.marksPerQuestion() : BigDecimal.ONE;
            Set<String> seenText = new HashSet<>();
            int verifiedCount = 0;
            List<Question> savedQuestions = new ArrayList<>();

            for (AiQuizProvider.GeneratedQuestion gq : generated) {
                String normKey = gq.questionText().toLowerCase().replaceAll("[^a-z0-9]", "");
                if (!seenText.add(normKey)) continue; // deduplicate

                var ver = evidenceVerifier.verify(gq, snippets);
                if (ver.verified()) verifiedCount++;

                String topicName = (gq.topic() == null || gq.topic().isBlank()) ? "General" : gq.topic().trim();
                Topic topic = topicRepository.findByCourseIdAndNameIgnoreCase(course.getId(), topicName)
                        .orElseGet(() -> {
                            Topic t = new Topic();
                            t.setCourse(course);
                            t.setName(topicName);
                            return topicRepository.save(t);
                        });

                Question q = new Question();
                q.setCourse(course);
                q.setInstructor(instructor);
                q.setTopic(topic);
                q.setTopicName(topic.getName());
                q.setAiJobId(job.getId());
                q.setQuestionText(gq.questionText().trim());
                q.setQuestionType(gq.questionType());
                q.setDifficulty(gq.difficulty() != null ? gq.difficulty() : req.difficulty());
                q.setCorrectAnswer(gq.correctAnswer().trim());
                q.setExplanation(gq.explanation());
                q.setMarks(marks);
                q.setReviewStatus(QuestionReviewStatus.DRAFT);
                q.setAiGenerated(true);
                q.setEvidenceVerified(ver.verified());
                q.setDemo(instructor.isDemo());

                if (gq.options() != null) {
                    int order = 0;
                    for (var o : gq.options()) {
                        QuestionOption qo = new QuestionOption();
                        qo.setQuestion(q);
                        qo.setOptionKey(o.key());
                        qo.setOptionText(o.text());
                        qo.setOptionOrder(order++);
                        qo.setCorrect(o.key().equalsIgnoreCase(gq.correctAnswer().trim()));
                        q.getOptions().add(qo);
                    }
                }

                QuestionSource src = new QuestionSource();
                src.setQuestion(q);
                if (ver.matchedSnippet() != null) {
                    src.setMaterialId(ver.matchedSnippet().materialId());
                    src.setDocumentName(ver.matchedSnippet().documentName());
                    src.setPageNumber(ver.matchedSnippet().pageNumber());
                    src.setSectionHeading(ver.matchedSnippet().sectionHeading());
                } else {
                    Long fallbackMatId = gq.sourceMaterialId() != null ? gq.sourceMaterialId() : materials.get(0).getId();
                    src.setMaterialId(fallbackMatId);
                    src.setDocumentName(docNames.getOrDefault(fallbackMatId, materials.get(0).getOriginalFilename()));
                    src.setPageNumber(gq.sourcePageNumber());
                    src.setSectionHeading(gq.sourceSectionHeading());
                }
                src.setExcerpt(gq.sourceExcerpt() != null && !gq.sourceExcerpt().isBlank() ? gq.sourceExcerpt() : "No excerpt provided.");
                src.setVerified(ver.verified());
                src.setVerificationNote(ver.note());
                q.getSources().add(src);

                savedQuestions.add(questionRepository.save(q));
            }

            job.setGeneratedCount(savedQuestions.size());
            job.setVerifiedCount(verifiedCount);
            job.setStage("READY_FOR_REVIEW");
            job.setStatus("COMPLETED");
            job.setProgressPercent(100);
            job = jobRepository.save(job);

            auditService.log(instructor, "AI_QUIZ_GENERATED", "AiGenerationJob", job.getId(),
                    "Generated " + savedQuestions.size() + " draft questions (" + verifiedCount + " verified)");
            return toDto(job, savedQuestions.stream().map(QuestionDto::from).toList());
        } catch (Exception ex) {
            job.setStatus("FAILED");
            job.setStage("FAILED");
            job.setErrorMessage(ex.getMessage());
            jobRepository.save(job);
            if (ex instanceof ApiException ae) throw ae;
            throw ApiException.serviceUnavailable("AI_JOB_FAILED", "Quiz generation failed: " + ex.getMessage());
        }
    }

    @GetMapping("/jobs")
    public List<AiJobDto> listJobs() {
        User instructor = securityUtils.requireRole(Role.INSTRUCTOR);
        return jobRepository.findByInstructorIdOrderByCreatedAtDesc(instructor.getId()).stream()
                .map(j -> toDto(j, List.of()))
                .toList();
    }

    @GetMapping("/jobs/{id}")
    public AiJobDto getJob(@PathVariable Long id) {
        User instructor = securityUtils.requireRole(Role.INSTRUCTOR);
        AiGenerationJob job = jobRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("AI generation job not found."));
        if (!job.getInstructor().getId().equals(instructor.getId())) {
            throw ApiException.forbidden("FORBIDDEN", "Access denied.");
        }
        List<QuestionDto> qs = questionRepository.findByAiJobIdOrderByIdAsc(job.getId()).stream()
                .map(QuestionDto::from).toList();
        return toDto(job, qs);
    }

    private AiJobDto toDto(AiGenerationJob j, List<QuestionDto> qs) {
        return new AiJobDto(
                j.getId(), j.getCourse().getId(), j.getCourse().getTitle(), j.getTitle(),
                j.getStage(), j.getStatus(), j.getProgressPercent(),
                j.getRequestedCount(), j.getGeneratedCount(), j.getVerifiedCount(),
                j.getQuestionType(), j.getDifficulty(), j.getTopicFocus(),
                j.getProviderName(), j.getErrorMessage(), j.getCreatedAt(), qs
        );
    }
}
