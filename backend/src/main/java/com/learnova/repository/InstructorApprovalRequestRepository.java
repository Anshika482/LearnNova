package com.learnova.repository;

import com.learnova.entity.ApprovalStatus;
import com.learnova.entity.InstructorApprovalRequest;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface InstructorApprovalRequestRepository extends JpaRepository<InstructorApprovalRequest, Long> {
    List<InstructorApprovalRequest> findByDemoAndStatusOrderByCreatedAtDesc(boolean demo, ApprovalStatus status);
    List<InstructorApprovalRequest> findByDemoOrderByCreatedAtDesc(boolean demo);
    Optional<InstructorApprovalRequest> findTopByUserIdOrderByCreatedAtDesc(Long userId);
    long countByDemoAndStatus(boolean demo, ApprovalStatus status);
}
