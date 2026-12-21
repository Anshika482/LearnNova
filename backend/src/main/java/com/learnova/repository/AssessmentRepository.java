package com.learnova.repository;

import com.learnova.entity.Assessment;
import com.learnova.entity.AssessmentStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface AssessmentRepository extends JpaRepository<Assessment, Long> {
    List<Assessment> findByCourseIdOrderByCreatedAtDesc(Long courseId);
    List<Assessment> findByCourseIdAndStatusOrderByCreatedAtDesc(Long courseId, AssessmentStatus status);
    List<Assessment> findByInstructorIdOrderByCreatedAtDesc(Long instructorId);
    List<Assessment> findByCourseIdInAndStatusOrderByCreatedAtDesc(List<Long> courseIds, AssessmentStatus status);
    long countByInstructorIdAndStatus(Long instructorId, AssessmentStatus status);
    long countByCourseIdAndStatus(Long courseId, AssessmentStatus status);
    long countByDemo(boolean demo);
}
