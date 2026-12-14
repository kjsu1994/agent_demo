package com.academy.domain.submission;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface SubmissionRepository extends JpaRepository<Submission, Long> {
    List<Submission> findByAssignmentIdOrderByPinnedDescCreatedAtDesc(Long assignmentId);
    List<Submission> findByStudentIdOrderByCreatedAtDesc(Long studentId);
    long countByAssignmentId(Long assignmentId);
    boolean existsByAssignmentIdAndStudentId(Long assignmentId, Long studentId);
    List<Submission> findByIdIn(List<Long> ids);
}