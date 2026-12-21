package com.learnova.repository;

import com.learnova.entity.DocumentSection;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface DocumentSectionRepository extends JpaRepository<DocumentSection, Long> {
    List<DocumentSection> findByMaterialIdOrderBySectionIndexAsc(Long materialId);
    List<DocumentSection> findByMaterialIdInOrderByMaterialIdAscSectionIndexAsc(List<Long> materialIds);
}
