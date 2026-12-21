package com.learnova.repository;

import com.learnova.entity.QuestionSource;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface QuestionSourceRepository extends JpaRepository<QuestionSource, Long> {
    List<QuestionSource> findByMaterialId(Long materialId);
}
