package com.academy.domain.assignment;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface AssignmentRepository extends JpaRepository<Assignment, Long> {
    List<Assignment> findAllByOrderByCreatedAtDesc();
    List<Assignment> findByCategorySlugOrderByCreatedAtDesc(String slug);
}