package com.learnova.repository;

import com.learnova.entity.Topic;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface TopicRepository extends JpaRepository<Topic, Long> {
    List<Topic> findByCourseIdOrderByNameAsc(Long courseId);
    Optional<Topic> findByCourseIdAndNameIgnoreCase(Long courseId, String name);
}
