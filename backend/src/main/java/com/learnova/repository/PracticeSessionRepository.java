package com.learnova.repository;

import com.learnova.entity.PracticeSession;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface PracticeSessionRepository extends JpaRepository<PracticeSession, Long> {
    List<PracticeSession> findByStudentIdOrderByCreatedAtDesc(Long studentId);
}
