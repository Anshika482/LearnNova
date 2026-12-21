package com.learnova.repository;

import com.learnova.entity.VerificationChallenge;
import com.learnova.entity.VerificationPurpose;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

public interface VerificationChallengeRepository extends JpaRepository<VerificationChallenge, Long> {
    List<VerificationChallenge> findByUserIdAndPurposeAndConsumedAtIsNullAndInvalidatedAtIsNull(Long userId, VerificationPurpose purpose);
    Optional<VerificationChallenge> findTopByUserIdAndPurposeAndConsumedAtIsNullAndInvalidatedAtIsNullOrderByCreatedAtDesc(Long userId, VerificationPurpose purpose);
    long countByUserIdAndPurposeAndCreatedAtAfter(Long userId, VerificationPurpose purpose, Instant since);
    Optional<VerificationChallenge> findTopByUserIdAndPurposeOrderByCreatedAtDesc(Long userId, VerificationPurpose purpose);
}
