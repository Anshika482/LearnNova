package com.learnova.repository;

import com.learnova.entity.StudyMaterial;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface StudyMaterialRepository extends JpaRepository<StudyMaterial, Long> {
    List<StudyMaterial> findByCourseIdOrderByCreatedAtDesc(Long courseId);
    List<StudyMaterial> findByInstructorIdOrderByCreatedAtDesc(Long instructorId);
    long countByCourseId(Long courseId);
    long countByInstructorId(Long instructorId);
    long countByDemo(boolean demo);
}
