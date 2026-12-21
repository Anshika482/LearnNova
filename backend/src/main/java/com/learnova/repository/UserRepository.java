package com.learnova.repository;

import com.learnova.entity.AccountStatus;
import com.learnova.entity.Role;
import com.learnova.entity.User;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmailIgnoreCase(String email);
    boolean existsByEmailIgnoreCase(String email);
    long countByRoleAndDemo(Role role, boolean demo);
    long countByStatusAndDemo(AccountStatus status, boolean demo);
    long countByRole(Role role);
    List<User> findByDemoTrue();

    @Query("""
        SELECT u FROM User u
        WHERE u.demo = :demo
          AND (:role IS NULL OR u.role = :role)
          AND (:status IS NULL OR u.status = :status)
          AND (:q IS NULL OR LOWER(u.fullName) LIKE LOWER(CONCAT('%', :q, '%')) OR LOWER(u.email) LIKE LOWER(CONCAT('%', :q, '%')))
        ORDER BY u.createdAt DESC
    """)
    Page<User> searchUsers(@Param("demo") boolean demo,
                           @Param("role") Role role,
                           @Param("status") AccountStatus status,
                           @Param("q") String q,
                           Pageable pageable);
}
