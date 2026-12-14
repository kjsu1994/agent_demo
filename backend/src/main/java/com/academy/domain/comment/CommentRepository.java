package com.academy.domain.comment;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CommentRepository extends JpaRepository<Comment, Long> {
    List<Comment> findBySubmissionIdOrderByCreatedAtAsc(Long submissionId);
    long countBySubmissionId(Long submissionId);
    void deleteBySubmissionId(Long submissionId);
}