package com.learnova.ai;

import com.learnova.entity.DifficultyLevel;
import com.learnova.entity.QuestionType;

import java.util.List;

public interface AiQuizProvider {
    String providerName();

    List<GeneratedQuestion> generateQuestions(GenerationPrompt prompt);

    GeneratedQuestion regenerateQuestion(RegeneratePrompt prompt);

    record SourceSnippet(
            Long materialId,
            String documentName,
            Integer pageNumber,
            String sectionHeading,
            String content
    ) {}

    record GenerationPrompt(
            String courseTitle,
            int count,
            QuestionType questionType,
            DifficultyLevel difficulty,
            String topicFocus,
            List<SourceSnippet> snippets
    ) {}

    record RegeneratePrompt(
            String courseTitle,
            String previousQuestionText,
            QuestionType questionType,
            DifficultyLevel difficulty,
            String topicFocus,
            List<SourceSnippet> snippets
    ) {}

    record GeneratedOption(String key, String text) {}

    record GeneratedQuestion(
            String questionText,
            QuestionType questionType,
            List<GeneratedOption> options,
            String correctAnswer,
            String explanation,
            String topic,
            DifficultyLevel difficulty,
            Long sourceMaterialId,
            Integer sourcePageNumber,
            String sourceSectionHeading,
            String sourceExcerpt
    ) {}
}
