package com.learnova.ai;

import com.learnova.entity.QuestionType;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;

/**
 * Offline local-development/demo provider that derives strictly document-grounded
 * draft questions from real sentences in uploaded study material sections.
 * Never used when AI_PROVIDER=gemini.
 */
@Component
@ConditionalOnProperty(name = "learnova.ai.provider", havingValue = "local")
public class LocalGroundedQuizProvider implements AiQuizProvider {

    @Override
    public String providerName() {
        return "local-grounded-dev";
    }

    @Override
    public List<GeneratedQuestion> generateQuestions(GenerationPrompt prompt) {
        List<CandidateSentence> sentences = extractSentences(prompt.snippets());
        List<GeneratedQuestion> results = new ArrayList<>();
        if (sentences.isEmpty()) {
            return results;
        }
        String topic = (prompt.topicFocus() != null && !prompt.topicFocus().isBlank())
                ? prompt.topicFocus().trim()
                : deriveTopic(prompt.snippets().get(0));

        int count = Math.min(prompt.count(), Math.max(1, sentences.size()));
        for (int i = 0; i < count; i++) {
            CandidateSentence target = sentences.get(i % sentences.size());
            String t = target.heading() != null && !target.heading().startsWith("Section") && !target.heading().startsWith("Page ")
                    ? target.heading() : topic;
            results.add(buildQuestion(target, sentences, i, prompt.questionType(), t, prompt.difficulty()));
        }
        return results;
    }

    @Override
    public GeneratedQuestion regenerateQuestion(RegeneratePrompt prompt) {
        List<CandidateSentence> sentences = extractSentences(prompt.snippets());
        CandidateSentence chosen = sentences.stream()
                .filter(s -> !prompt.previousQuestionText().contains(s.sentence().substring(0, Math.min(20, s.sentence().length()))))
                .findFirst()
                .orElse(sentences.get(0));
        String topic = (prompt.topicFocus() != null && !prompt.topicFocus().isBlank())
                ? prompt.topicFocus().trim()
                : deriveTopic(prompt.snippets().get(0));
        return buildQuestion(chosen, sentences, 1, prompt.questionType(), topic, prompt.difficulty());
    }

    private GeneratedQuestion buildQuestion(CandidateSentence target, List<CandidateSentence> pool,
                                            int seed, QuestionType type, String topic,
                                            com.learnova.entity.DifficultyLevel diff) {
        String quote = target.sentence();
        String snippetShort = quote.length() > 220 ? quote.substring(0, 220).trim() + "..." : quote;

        if (type == QuestionType.TRUE_FALSE) {
            return new GeneratedQuestion(
                    "According to the study material, is the following statement true or false? \"" + snippetShort + "\"",
                    QuestionType.TRUE_FALSE,
                    List.of(new GeneratedOption("TRUE", "True"), new GeneratedOption("FALSE", "False")),
                    "TRUE",
                    "This statement is directly supported by \"" + target.documentName() + "\".",
                    topic, diff,
                    target.materialId(), target.pageNumber(), target.heading(), quote
            );
        }

        if (type == QuestionType.SHORT_ANSWER) {
            String keyPhrase = extractKeyPhrase(quote);
            return new GeneratedQuestion(
                    "Based on the section \"" + (target.heading() != null ? target.heading() : topic)
                            + "\", briefly explain the concept related to: " + keyPhrase + ".",
                    QuestionType.SHORT_ANSWER,
                    List.of(),
                    quote,
                    "Reference excerpt from \"" + target.documentName() + "\": " + quote,
                    topic, diff,
                    target.materialId(), target.pageNumber(), target.heading(), quote
            );
        }

        // Multiple Choice — pick 3 plausible distractors from other sentences' key clauses
        String correctClause = summarizeClause(quote);
        List<String> distractors = new ArrayList<>();
        for (int j = 0; j < pool.size() && distractors.size() < 3; j++) {
            if (pool.get(j) == target) continue;
            String d = summarizeClause(pool.get(j).sentence());
            if (!d.equalsIgnoreCase(correctClause) && distractors.stream().noneMatch(x -> x.equalsIgnoreCase(d))) {
                distractors.add(d);
            }
        }
        while (distractors.size() < 3) {
            distractors.add("None of the mechanisms described in the source document apply.");
        }

        String[] keys = {"A", "B", "C", "D"};
        int correctIdx = seed % 4;
        List<GeneratedOption> options = new ArrayList<>();
        int dIdx = 0;
        for (int k = 0; k < 4; k++) {
            options.add(new GeneratedOption(keys[k], k == correctIdx ? correctClause : distractors.get(dIdx++)));
        }
        String keyword = extractKeyPhrase(quote);
        return new GeneratedQuestion(
                "According to \"" + target.documentName() + "\", which statement accurately describes " + keyword + "?",
                QuestionType.MULTIPLE_CHOICE,
                options,
                keys[correctIdx],
                "Directly supported by source evidence: \"" + quote + "\"",
                topic, diff,
                target.materialId(), target.pageNumber(), target.heading(), quote
        );
    }

    private List<CandidateSentence> extractSentences(List<SourceSnippet> snippets) {
        List<CandidateSentence> out = new ArrayList<>();
        for (SourceSnippet s : snippets) {
            String[] parts = s.content().split("(?<=[.!?])\\s+");
            for (String p : parts) {
                String clean = p.replaceAll("\\s+", " ").trim();
                if (clean.length() >= 45 && clean.length() <= 360) {
                    out.add(new CandidateSentence(s.materialId(), s.documentName(), s.pageNumber(), s.sectionHeading(), clean));
                }
            }
        }
        if (out.isEmpty() && !snippets.isEmpty()) {
            SourceSnippet first = snippets.get(0);
            String txt = first.content().trim();
            out.add(new CandidateSentence(first.materialId(), first.documentName(), first.pageNumber(), first.sectionHeading(),
                    txt.length() > 300 ? txt.substring(0, 300) : txt));
        }
        return out;
    }

    private String extractKeyPhrase(String sentence) {
        String[] words = sentence.split("\\s+");
        int take = Math.min(4, words.length);
        String phrase = String.join(" ", Arrays.copyOfRange(words, 0, take)).replaceAll("[^A-Za-z0-9\\s-]", "").trim();
        return phrase.isEmpty() ? "this concept" : phrase.toLowerCase(Locale.ROOT);
    }

    private String summarizeClause(String sentence) {
        return sentence.length() > 130 ? sentence.substring(0, 127).trim() + "..." : sentence;
    }

    private String deriveTopic(SourceSnippet s) {
        if (s.sectionHeading() != null && !s.sectionHeading().startsWith("Section") && !s.sectionHeading().startsWith("Page ")) {
            return s.sectionHeading();
        }
        return "Core Concepts";
    }

    private record CandidateSentence(Long materialId, String documentName, Integer pageNumber, String heading, String sentence) {}
}
