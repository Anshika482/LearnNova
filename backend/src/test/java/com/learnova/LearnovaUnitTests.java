package com.learnova;

import com.learnova.ai.AiQuizProvider;
import com.learnova.ai.SourceEvidenceVerifier;
import com.learnova.analytics.MasteryCalculator;
import com.learnova.auth.AuthService;
import com.learnova.common.ApiException;
import com.learnova.entity.DifficultyLevel;
import com.learnova.entity.MasteryLevel;
import com.learnova.entity.QuestionType;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class LearnovaUnitTests {

    @Test
    void passwordPolicy_acceptsStrongPassword() {
        assertDoesNotThrow(() -> AuthService.validatePasswordPolicy("Learnova!2026", "Learnova!2026"));
    }

    @Test
    void passwordPolicy_rejectsWeakOrMismatched() {
        assertThrows(ApiException.class, () -> AuthService.validatePasswordPolicy("weak", "weak"));
        assertThrows(ApiException.class, () -> AuthService.validatePasswordPolicy("Learnova!2026", "Different!2026"));
        assertThrows(ApiException.class, () -> AuthService.validatePasswordPolicy("nouppercase1!", "nouppercase1!"));
    }

    @Test
    void masteryCalculator_enforcesMinimumQuestionsAndThresholds() {
        assertEquals(MasteryLevel.INSUFFICIENT_DATA, MasteryCalculator.classify(new BigDecimal("100.00"), 1));
        assertEquals(MasteryLevel.MASTERED, MasteryCalculator.classify(new BigDecimal("90.00"), 4));
        assertEquals(MasteryLevel.PROFICIENT, MasteryCalculator.classify(new BigDecimal("75.00"), 4));
        assertEquals(MasteryLevel.DEVELOPING, MasteryCalculator.classify(new BigDecimal("50.00"), 4));
        assertEquals(MasteryLevel.NEEDS_PRACTICE, MasteryCalculator.classify(new BigDecimal("33.33"), 3));
        assertEquals(new BigDecimal("66.67"), MasteryCalculator.computeScore(2, 3));
    }

    @Test
    void sourceEvidenceVerifier_acceptsVerbatimAndRejectsFabricated() {
        SourceEvidenceVerifier verifier = new SourceEvidenceVerifier();
        var snippet = new AiQuizProvider.SourceSnippet(
                10L, "DBMS_Notes.pdf", 2, "Normalization",
                "Third Normal Form (3NF) eliminates transitive dependencies between non-key attributes."
        );
        var validQ = new AiQuizProvider.GeneratedQuestion(
                "What does 3NF eliminate?", QuestionType.MULTIPLE_CHOICE, List.of(), "A",
                "Explained in notes", "Normalization", DifficultyLevel.INTERMEDIATE,
                10L, 2, "Normalization",
                "Third Normal Form (3NF) eliminates transitive dependencies between non-key attributes."
        );
        var resValid = verifier.verify(validQ, List.of(snippet));
        assertTrue(resValid.verified());
        assertEquals(2, resValid.matchedSnippet().pageNumber());

        var fakeQ = new AiQuizProvider.GeneratedQuestion(
                "Fake?", QuestionType.MULTIPLE_CHOICE, List.of(), "A",
                "No source", "Other", DifficultyLevel.BEGINNER,
                10L, 99, "Invented",
                "Quantum entanglement powers relational primary keys across distributed mars servers."
        );
        var resFake = verifier.verify(fakeQ, List.of(snippet));
        assertFalse(resFake.verified());
    }
}
