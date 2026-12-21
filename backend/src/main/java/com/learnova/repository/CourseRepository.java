package com.learnova.repository;

import com.learnova.entity.Course;
import com.learnova.entity.CourseStatus;
import com.learnova.entity.DifficultyLevel;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface CourseRepository extends JpaRepository<Course, Long> {
    List<Course> findByInstructorIdOrderByUpdatedAtDesc(Long instructorId);
    List<Course> findByStatusAndDemoOrderByCreatedAtDesc(CourseStatus status, boolean demo);
    long countByInstructorId(Long instructorId);
    long countByInstructorIdAndStatus(Long instructorId, CourseStatus status);
    long countByDemo(boolean demo);
    long countByDemoAndStatus(boolean demo, CourseStatus status);

    @Query("""
        SELECT c FROM Course c
        WHERE c.status = :status
          AND c.demo = :demo
          AND (:category IS NULL OR LOWER(c.category) = LOWER(:category))
          AND (:difficulty IS NULL OR c.difficulty = :difficulty)
          AND (:q IS NULL OR LOWER(c.title) LIKE LOWER(CONCAT('%', :q, '%')) OR LOWER(c.description) LIKE LOWER(CONCAT('%', :q, '%')))
        ORDER BY c.createdAt DESC
    """)
    Page<Course> searchPublished(@Param("status") CourseStatus status,
                                 @Param("demo") boolean demo,
                                 @Param("category") String category,
                                 @Param("difficulty") DifficultyLevel difficulty,
                                 @Param("q") String q,
                                 Pageable pageable);
}
