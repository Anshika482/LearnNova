package com.learnova.repository;

import com.learnova.entity.AuditLog;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface AuditLogRepository extends JpaRepository<AuditLog, Long> {
    Page<AuditLog> findByDemoOrderByCreatedAtDesc(boolean demo, Pageable pageable);
    List<AuditLog> findTop20ByDemoOrderByCreatedAtDesc(boolean demo);
}
