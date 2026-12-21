package com.learnova.repository;

import com.learnova.entity.AssessmentAttempt;
import com.learnova.entity.AttemptStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface AssessmentAttemptRepository extends JpaRepository<AssessmentAttempt, Long> {
    List<AssessmentAttempt> findByStudentIdOrderByStartedAtDesc(Long studentId);
    List<AssessmentAttempt> findByAssessmentIdOrderByStartedAtDesc(Long assessmentId);
    List<AssessmentAttempt> findByAssessmentIdAndStudentIdOrderByAttemptNumberDesc(Long assessmentId, Long studentId);
    Optional<AssessmentAttempt> findFirstByAssessmentIdAndStudentIdAndStatus(Long assessmentId, Long studentId, AttemptStatus status);
    int countByAssessmentIdAndStudentId(Long assessmentId, Long studentId);
    long countByDemo(boolean demo);

    @Query("SELECT a FROM AssessmentAttempt a WHERE a.assessment.course.id = :courseId ORDER BY a.startedAt DESC")
    List<AssessmentAttempt> findByCourseId(@Param("courseId") Long courseId);

    @Query("SELECT a FROM AssessmentAttempt a WHERE a.assessment.instructor.id = :instructorId ORDER BY a.startedAt DESC")
    List<AssessmentAttempt> findByInstructorId(@Param("instructorId") Long instructorId);
}
