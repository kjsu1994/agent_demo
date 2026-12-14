package com.academy.domain.category;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface AssignmentCategoryRepository extends JpaRepository<AssignmentCategory, Long> {
    List<AssignmentCategory> findByActiveTrueOrderByDisplayOrderAscIdAsc();
    List<AssignmentCategory> findAllByOrderByDisplayOrderAscIdAsc();
    Optional<AssignmentCategory> findBySlug(String slug);
    boolean existsBySlug(String slug);
}