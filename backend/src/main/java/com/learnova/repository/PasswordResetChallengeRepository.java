package com.learnova.repository;

import com.learnova.entity.PasswordResetChallenge;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

public interface PasswordResetChallengeRepository extends JpaRepository<PasswordResetChallenge, Long> {
    List<PasswordResetChallenge> findByUserIdAndConsumedAtIsNullAndInvalidatedAtIsNull(Long userId);
    Optional<PasswordResetChallenge> findTopByUserIdAndConsumedAtIsNullAndInvalidatedAtIsNullOrderByCreatedAtDesc(Long userId);
    Optional<PasswordResetChallenge> findTopByUserIdOrderByCreatedAtDesc(Long userId);
    long countByUserIdAndCreatedAtAfter(Long userId, Instant since);
    Optional<PasswordResetChallenge> findByResetTokenHashAndConsumedAtIsNullAndInvalidatedAtIsNull(String resetTokenHash);
}
