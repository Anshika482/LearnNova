package com.learnova.question;

import com.learnova.entity.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public record QuestionDto(
        Long id,
        Long courseId,
        String courseTitle,
        String topicName,
        Long aiJobId,
        String questionText,
        QuestionType questionType,
        DifficultyLevel difficulty,
        String correctAnswer,
        String explanation,
        BigDecimal marks,
        QuestionReviewStatus reviewStatus,
        boolean aiGenerated,
        boolean evidenceVerified,
        List<OptionDto> options,
        List<SourceDto> sources,
        Instant createdAt,
        Instant updatedAt
) {
    public record OptionDto(Long id, String optionKey, String optionText, boolean isCorrect) {
        public static OptionDto from(QuestionOption o) {
            return new OptionDto(o.getId(), o.getOptionKey(), o.getOptionText(), o.isCorrect());
        }
    }

    public record SourceDto(
            Long id, Long materialId, String documentName, Integer pageNumber,
            String sectionHeading, String excerpt, boolean verified, String verificationNote
    ) {
        public static SourceDto from(QuestionSource s) {
            return new SourceDto(s.getId(), s.getMaterialId(), s.getDocumentName(),
                    s.getPageNumber(), s.getSectionHeading(), s.getExcerpt(),
                    s.isVerified(), s.getVerificationNote());
        }
    }

    public static QuestionDto from(Question q) {
        return new QuestionDto(
                q.getId(),
                q.getCourse().getId(),
                q.getCourse().getTitle(),
                q.getTopicName(),
                q.getAiJobId(),
                q.getQuestionText(),
                q.getQuestionType(),
                q.getDifficulty(),
                q.getCorrectAnswer(),
                q.getExplanation(),
                q.getMarks(),
                q.getReviewStatus(),
                q.isAiGenerated(),
                q.isEvidenceVerified(),
                q.getOptions().stream().map(OptionDto::from).toList(),
                q.getSources().stream().map(SourceDto::from).toList(),
                q.getCreatedAt(),
                q.getUpdatedAt()
        );
    }
}
