package com.learnova.repository;

import com.learnova.entity.DifficultyLevel;
import com.learnova.entity.Question;
import com.learnova.entity.QuestionReviewStatus;
import com.learnova.entity.QuestionType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface QuestionRepository extends JpaRepository<Question, Long> {
    List<Question> findByCourseIdAndArchivedFalseOrderByCreatedAtDesc(Long courseId);
    List<Question> findByAiJobIdOrderByIdAsc(Long aiJobId);
    List<Question> findByCourseIdAndReviewStatusAndArchivedFalse(Long courseId, QuestionReviewStatus status);
    List<Question> findByCourseIdAndTopicNameIgnoreCaseAndReviewStatusAndArchivedFalse(Long courseId, String topicName, QuestionReviewStatus status);
    long countByInstructorIdAndArchivedFalse(Long instructorId);
    long countByCourseIdAndReviewStatusAndArchivedFalse(Long courseId, QuestionReviewStatus status);

    @Query("""
        SELECT q FROM Question q
        WHERE q.instructor.id = :instructorId
          AND q.archived = false
          AND (:courseId IS NULL OR q.course.id = :courseId)
          AND (:status IS NULL OR q.reviewStatus = :status)
          AND (:difficulty IS NULL OR q.difficulty = :difficulty)
          AND (:type IS NULL OR q.questionType = :type)
          AND (:topic IS NULL OR LOWER(q.topicName) LIKE LOWER(CONCAT('%', :topic, '%')))
          AND (:q IS NULL OR LOWER(q.questionText) LIKE LOWER(CONCAT('%', :q, '%')))
        ORDER BY q.createdAt DESC
    """)
    List<Question> searchInstructorQuestions(@Param("instructorId") Long instructorId,
                                             @Param("courseId") Long courseId,
                                             @Param("status") QuestionReviewStatus status,
                                             @Param("difficulty") DifficultyLevel difficulty,
                                             @Param("type") QuestionType type,
                                             @Param("topic") String topic,
                                             @Param("q") String q);
}
