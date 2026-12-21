package com.learnova.ai;

import org.springframework.stereotype.Component;

import java.util.Arrays;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * Verifies that AI-generated supporting excerpts actually appear in the selected
 * source document sections so Learnova never displays fabricated citations.
 */
@Component
public class SourceEvidenceVerifier {

    public record VerificationResult(boolean verified, String note, AiQuizProvider.SourceSnippet matchedSnippet) {}

    public VerificationResult verify(AiQuizProvider.GeneratedQuestion q, List<AiQuizProvider.SourceSnippet> snippets) {
        if (q.sourceExcerpt() == null || q.sourceExcerpt().trim().length() < 15) {
            return new VerificationResult(false, "Missing or insufficient supporting excerpt.", null);
        }
        String normExcerpt = normalize(q.sourceExcerpt());

        // Pass 1: exact normalized substring match
        for (AiQuizProvider.SourceSnippet s : snippets) {
            String normContent = normalize(s.content());
            if (normContent.contains(normExcerpt)) {
                return new VerificationResult(true, "Verified verbatim excerpt in source document.", s);
            }
        }

        // Pass 2: high token-overlap verification (handles minor whitespace/punctuation drift)
        Set<String> excerptTokens = tokenize(normExcerpt);
        if (excerptTokens.size() >= 4) {
            AiQuizProvider.SourceSnippet bestSnippet = null;
            double bestScore = 0.0;
            for (AiQuizProvider.SourceSnippet s : snippets) {
                Set<String> contentTokens = tokenize(normalize(s.content()));
                long matched = excerptTokens.stream().filter(contentTokens::contains).count();
                double ratio = (double) matched / excerptTokens.size();
                if (ratio > bestScore) {
                    bestScore = ratio;
                    bestSnippet = s;
                }
            }
            if (bestScore >= 0.80 && bestSnippet != null) {
                int pct = (int) Math.round(bestScore * 100);
                return new VerificationResult(true, "Verified against source content (" + pct + "% token match).", bestSnippet);
            }
            return new VerificationResult(false,
                    "Excerpt could not be verified in selected documents (best match " + Math.round(bestScore * 100) + "%). Please review manually.",
                    null);
        }

        return new VerificationResult(false, "Excerpt could not be verified against selected documents.", null);
    }

    private String normalize(String s) {
        return s.toLowerCase()
                .replaceAll("[^a-z0-9\\s]", " ")
                .replaceAll("\\s+", " ")
                .trim();
    }

    private Set<String> tokenize(String norm) {
        return Arrays.stream(norm.split(" "))
                .filter(t -> t.length() > 2)
                .collect(Collectors.toSet());
    }
}
