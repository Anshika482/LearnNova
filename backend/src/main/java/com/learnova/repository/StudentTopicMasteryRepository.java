package com.learnova.repository;

import com.learnova.entity.StudentTopicMastery;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface StudentTopicMasteryRepository extends JpaRepository<StudentTopicMastery, Long> {
    List<StudentTopicMastery> findByStudentIdOrderByMasteryScoreAsc(Long studentId);
    List<StudentTopicMastery> findByStudentIdAndCourseIdOrderByMasteryScoreAsc(Long studentId, Long courseId);
    List<StudentTopicMastery> findByCourseId(Long courseId);
    Optional<StudentTopicMastery> findByStudentIdAndCourseIdAndTopicNameIgnoreCase(Long studentId, Long courseId, String topicName);
}
