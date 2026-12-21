package com.learnova.analytics;

import com.learnova.entity.MasteryLevel;

import java.math.BigDecimal;
import java.math.RoundingMode;

/**
 * Transparent, documented topic mastery scoring formula:
 * - Requires at least 2 answered questions to assign a confidence-backed mastery level
 *   (fewer than 2 yields INSUFFICIENT_DATA).
 * - Mastery score = (correctCount / totalAnswered) * 100 rounded to 2 decimal places.
 * - Thresholds:
 *     >= 85%  -> MASTERED
 *     >= 70%  -> PROFICIENT
 *     >= 50%  -> DEVELOPING
 *     <  50%  -> NEEDS_PRACTICE
 */
public final class MasteryCalculator {
    public static final int MIN_QUESTIONS_FOR_CLASSIFICATION = 2;

    private MasteryCalculator() {}

    public static BigDecimal computeScore(int correctCount, int totalAnswered) {
        if (totalAnswered <= 0) return BigDecimal.ZERO;
        return BigDecimal.valueOf(correctCount)
                .multiply(BigDecimal.valueOf(100))
                .divide(BigDecimal.valueOf(totalAnswered), 2, RoundingMode.HALF_UP);
    }

    public static MasteryLevel classify(BigDecimal score, int totalAnswered) {
        if (totalAnswered < MIN_QUESTIONS_FOR_CLASSIFICATION) {
            return MasteryLevel.INSUFFICIENT_DATA;
        }
        double v = score.doubleValue();
        if (v >= 85.0) return MasteryLevel.MASTERED;
        if (v >= 70.0) return MasteryLevel.PROFICIENT;
        if (v >= 50.0) return MasteryLevel.DEVELOPING;
        return MasteryLevel.NEEDS_PRACTICE;
    }
}
