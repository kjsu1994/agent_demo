package com.academy.domain.feedback;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface InstructorFeedbackRepository extends JpaRepository<InstructorFeedback, Long> {
    Optional<InstructorFeedback> findBySubmissionId(Long submissionId);
    void deleteBySubmissionId(Long submissionId);
}