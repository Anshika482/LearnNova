package com.learnova.question;

import com.learnova.ai.AiQuizProvider;
import com.learnova.ai.SourceEvidenceVerifier;
import com.learnova.common.ApiException;
import com.learnova.common.AuditService;
import com.learnova.entity.*;
import com.learnova.repository.*;
import com.learnova.security.SecurityUtils;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/questions")
@Transactional(readOnly = true)
public class QuestionController {
    private final QuestionRepository questionRepository;
    private final CourseRepository courseRepository;
    private final TopicRepository topicRepository;
    private final DocumentSectionRepository sectionRepository;
    private final StudyMaterialRepository materialRepository;
    private final AiQuizProvider aiProvider;
    private final SourceEvidenceVerifier evidenceVerifier;
    private final SecurityUtils securityUtils;
    private final AuditService auditService;

    public QuestionController(QuestionRepository questionRepository,
                              CourseRepository courseRepository,
                              TopicRepository topicRepository,
                              DocumentSectionRepository sectionRepository,
                              StudyMaterialRepository materialRepository,
                              AiQuizProvider aiProvider,
                              SourceEvidenceVerifier evidenceVerifier,
                              SecurityUtils securityUtils,
                              AuditService auditService) {
        this.questionRepository = questionRepository;
        this.courseRepository = courseRepository;
        this.topicRepository = topicRepository;
        this.sectionRepository = sectionRepository;
        this.materialRepository = materialRepository;
        this.aiProvider = aiProvider;
        this.evidenceVerifier = evidenceVerifier;
        this.securityUtils = securityUtils;
        this.auditService = auditService;
    }

    public record OptionInput(@NotBlank String optionKey, @NotBlank String optionText) {}

    public record QuestionWriteRequest(
            @NotNull Long courseId,
            @NotBlank String topicName,
            @NotBlank String questionText,
            @NotNull QuestionType questionType,
            @NotNull DifficultyLevel difficulty,
            @NotBlank String correctAnswer,
            String explanation,
            @DecimalMin("0.5") BigDecimal marks,
            List<OptionInput> options,
            String sourceDocumentName,
            Integer sourcePageNumber,
            String sourceExcerpt
    ) {}

    @GetMapping
    public List<QuestionDto> list(
            @RequestParam(required = false) Long courseId,
            @RequestParam(required = false) QuestionReviewStatus status,
            @RequestParam(required = false) DifficultyLevel difficulty,
            @RequestParam(required = false) QuestionType type,
            @RequestParam(required = false) String topic,
            @RequestParam(required = false) String q
    ) {
        User instructor = securityUtils.requireRole(Role.INSTRUCTOR);
        String topicFilter = (topic == null || topic.isBlank()) ? null : topic.trim();
        String query = (q == null || q.isBlank()) ? null : q.trim();
        return questionRepository.searchInstructorQuestions(
                        instructor.getId(), courseId, status, difficulty, type, topicFilter, query)
                .stream().map(QuestionDto::from).toList();
    }

    @GetMapping("/{id}")
    public QuestionDto get(@PathVariable Long id) {
        User instructor = securityUtils.requireRole(Role.INSTRUCTOR);
        return QuestionDto.from(requireOwned(id, instructor));
    }

    @PostMapping
    @Transactional
    public ResponseEntity<QuestionDto> create(@Valid @RequestBody QuestionWriteRequest req) {
        User instructor = securityUtils.requireRole(Role.INSTRUCTOR);
        Course course = courseRepository.findById(req.courseId())
                .orElseThrow(() -> ApiException.notFound("Course not found."));
        if (!course.getInstructor().getId().equals(instructor.getId())) {
            throw ApiException.forbidden("FORBIDDEN", "You can only create questions for your own courses.");
        }

        Topic topic = upsertTopic(course, req.topicName().trim());
        Question q = new Question();
        q.setCourse(course);
        q.setInstructor(instructor);
        q.setTopic(topic);
        q.setTopicName(topic.getName());
        q.setQuestionText(req.questionText().trim());
        q.setQuestionType(req.questionType());
        q.setDifficulty(req.difficulty());
        q.setCorrectAnswer(req.correctAnswer().trim());
        q.setExplanation(req.explanation());
        q.setMarks(req.marks() != null ? req.marks() : BigDecimal.ONE);
        q.setReviewStatus(QuestionReviewStatus.APPROVED);
        q.setAiGenerated(false);
        q.setEvidenceVerified(req.sourceExcerpt() != null && !req.sourceExcerpt().isBlank());
        q.setDemo(instructor.isDemo());
        applyOptions(q, req.options(), req.correctAnswer().trim(), req.questionType());

        if (req.sourceExcerpt() != null && !req.sourceExcerpt().isBlank()) {
            QuestionSource s = new QuestionSource();
            s.setQuestion(q);
            s.setDocumentName(req.sourceDocumentName() != null && !req.sourceDocumentName().isBlank()
                    ? req.sourceDocumentName() : "Instructor Reference");
            s.setPageNumber(req.sourcePageNumber());
            s.setExcerpt(req.sourceExcerpt().trim());
            s.setVerified(true);
            s.setVerificationNote("Instructor-provided reference.");
            q.getSources().add(s);
        }

        q = questionRepository.save(q);
        auditService.log(instructor, "QUESTION_CREATED", "Question", q.getId(), "Created manual question");
        return ResponseEntity.status(HttpStatus.CREATED).body(QuestionDto.from(q));
    }

    @PutMapping("/{id}")
    @Transactional
    public QuestionDto update(@PathVariable Long id, @Valid @RequestBody QuestionWriteRequest req) {
        User instructor = securityUtils.requireRole(Role.INSTRUCTOR);
        Question q = requireOwned(id, instructor);
        Topic topic = upsertTopic(q.getCourse(), req.topicName().trim());
        q.setTopic(topic);
        q.setTopicName(topic.getName());
        q.setQuestionText(req.questionText().trim());
        q.setQuestionType(req.questionType());
        q.setDifficulty(req.difficulty());
        q.setCorrectAnswer(req.correctAnswer().trim());
        q.setExplanation(req.explanation());
        q.setMarks(req.marks() != null ? req.marks() : q.getMarks());
        q.getOptions().clear();
        applyOptions(q, req.options(), req.correctAnswer().trim(), req.questionType());
        q = questionRepository.save(q);
        auditService.log(instructor, "QUESTION_UPDATED", "Question", q.getId(), "Updated question");
        return QuestionDto.from(q);
    }

    @PostMapping("/{id}/approve")
    @Transactional
    public QuestionDto approve(@PathVariable Long id) {
        User instructor = securityUtils.requireRole(Role.INSTRUCTOR);
        Question q = requireOwned(id, instructor);
        q.setReviewStatus(QuestionReviewStatus.APPROVED);
        q = questionRepository.save(q);
        auditService.log(instructor, "QUESTION_APPROVED", "Question", q.getId(), "Approved question");
        return QuestionDto.from(q);
    }

    @PostMapping("/{id}/reject")
    @Transactional
    public QuestionDto reject(@PathVariable Long id) {
        User instructor = securityUtils.requireRole(Role.INSTRUCTOR);
        Question q = requireOwned(id, instructor);
        q.setReviewStatus(QuestionReviewStatus.REJECTED);
        q = questionRepository.save(q);
        auditService.log(instructor, "QUESTION_REJECTED", "Question", q.getId(), "Rejected question");
        return QuestionDto.from(q);
    }

    @PostMapping("/{id}/regenerate")
    @Transactional
    public QuestionDto regenerate(@PathVariable Long id) {
        User instructor = securityUtils.requireRole(Role.INSTRUCTOR);
        Question q = requireOwned(id, instructor);
        List<StudyMaterial> mats = materialRepository.findByCourseIdOrderByCreatedAtDesc(q.getCourse().getId()).stream()
                .filter(m -> m.getProcessingStatus() == ProcessingStatus.READY)
                .toList();
        if (mats.isEmpty()) {
            throw ApiException.badRequest("NO_READY_MATERIALS", "Upload a processed document in this course before regenerating.");
        }
        List<Long> matIds = mats.stream().map(StudyMaterial::getId).toList();
        Map<Long, String> names = mats.stream().collect(java.util.stream.Collectors.toMap(StudyMaterial::getId, StudyMaterial::getOriginalFilename));
        List<AiQuizProvider.SourceSnippet> snippets = sectionRepository
                .findByMaterialIdInOrderByMaterialIdAscSectionIndexAsc(matIds).stream()
                .map(s -> new AiQuizProvider.SourceSnippet(
                        s.getMaterial().getId(), names.get(s.getMaterial().getId()),
                        s.getPageNumber(), s.getHeading(), s.getContent()))
                .toList();

        var gq = aiProvider.regenerateQuestion(new AiQuizProvider.RegeneratePrompt(
                q.getCourse().getTitle(), q.getQuestionText(), q.getQuestionType(),
                q.getDifficulty(), q.getTopicName(), snippets));
        var ver = evidenceVerifier.verify(gq, snippets);

        q.setQuestionText(gq.questionText());
        q.setCorrectAnswer(gq.correctAnswer());
        q.setExplanation(gq.explanation());
        q.setReviewStatus(QuestionReviewStatus.DRAFT);
        q.setEvidenceVerified(ver.verified());
        q.getOptions().clear();
        if (gq.options() != null) {
            int idx = 0;
            for (var o : gq.options()) {
                QuestionOption qo = new QuestionOption();
                qo.setQuestion(q);
                qo.setOptionKey(o.key());
                qo.setOptionText(o.text());
                qo.setOptionOrder(idx++);
                qo.setCorrect(o.key().equalsIgnoreCase(gq.correctAnswer()));
                q.getOptions().add(qo);
            }
        }
        q.getSources().clear();
        QuestionSource src = new QuestionSource();
        src.setQuestion(q);
        if (ver.matchedSnippet() != null) {
            src.setMaterialId(ver.matchedSnippet().materialId());
            src.setDocumentName(ver.matchedSnippet().documentName());
            src.setPageNumber(ver.matchedSnippet().pageNumber());
            src.setSectionHeading(ver.matchedSnippet().sectionHeading());
        } else {
            src.setMaterialId(mats.get(0).getId());
            src.setDocumentName(mats.get(0).getOriginalFilename());
        }
        src.setExcerpt(gq.sourceExcerpt() != null ? gq.sourceExcerpt() : "No excerpt provided.");
        src.setVerified(ver.verified());
        src.setVerificationNote(ver.note());
        q.getSources().add(src);
        q = questionRepository.save(q);
        auditService.log(instructor, "QUESTION_REGENERATED", "Question", q.getId(), "Regenerated AI question");
        return QuestionDto.from(q);
    }

    @DeleteMapping("/{id}")
    @Transactional
    public Map<String, String> archive(@PathVariable Long id) {
        User instructor = securityUtils.requireRole(Role.INSTRUCTOR);
        Question q = requireOwned(id, instructor);
        q.setArchived(true);
        questionRepository.save(q);
        auditService.log(instructor, "QUESTION_ARCHIVED", "Question", q.getId(), "Archived question");
        return Map.of("message", "Question archived.");
    }

    private Question requireOwned(Long id, User instructor) {
        Question q = questionRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Question not found."));
        if (!q.getInstructor().getId().equals(instructor.getId())) {
            throw ApiException.forbidden("FORBIDDEN", "You can only access your own question bank.");
        }
        return q;
    }

    private Topic upsertTopic(Course course, String name) {
        return topicRepository.findByCourseIdAndNameIgnoreCase(course.getId(), name)
                .orElseGet(() -> {
                    Topic t = new Topic();
                    t.setCourse(course);
                    t.setName(name);
                    return topicRepository.save(t);
                });
    }

    private void applyOptions(Question q, List<OptionInput> options, String correctKey, QuestionType type) {
        if (type == QuestionType.TRUE_FALSE && (options == null || options.isEmpty())) {
            QuestionOption t = new QuestionOption();
            t.setQuestion(q); t.setOptionKey("TRUE"); t.setOptionText("True"); t.setOptionOrder(0);
            t.setCorrect("TRUE".equalsIgnoreCase(correctKey));
            QuestionOption f = new QuestionOption();
            f.setQuestion(q); f.setOptionKey("FALSE"); f.setOptionText("False"); f.setOptionOrder(1);
            f.setCorrect("FALSE".equalsIgnoreCase(correctKey));
            q.getOptions().add(t); q.getOptions().add(f);
            return;
        }
        if (options == null) return;
        int idx = 0;
        for (OptionInput oi : options) {
            QuestionOption qo = new QuestionOption();
            qo.setQuestion(q);
            qo.setOptionKey(oi.optionKey().trim());
            qo.setOptionText(oi.optionText().trim());
            qo.setOptionOrder(idx++);
            qo.setCorrect(oi.optionKey().trim().equalsIgnoreCase(correctKey));
            q.getOptions().add(qo);
        }
    }
}
