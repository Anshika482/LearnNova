package com.learnova.repository;

import com.learnova.entity.AiGenerationJob;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.Instant;
import java.util.List;

public interface AiGenerationJobRepository extends JpaRepository<AiGenerationJob, Long> {
    List<AiGenerationJob> findByInstructorIdOrderByCreatedAtDesc(Long instructorId);
    long countByInstructorIdAndCreatedAtAfter(Long instructorId, Instant since);
}
