package com.academy.domain.feedback;

import com.academy.domain.submission.Submission;
import com.academy.domain.user.User;
import jakarta.persistence.*;

import java.time.Instant;

@Entity
@Table(name = "instructor_feedbacks")
public class InstructorFeedback {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "submission_id", unique = true)
    private Submission submission;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "instructor_id")
    private User instructor;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String content;

    @Column(nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    @Column(nullable = false)
    private Instant updatedAt = Instant.now();

    protected InstructorFeedback() {}

    public InstructorFeedback(Submission submission, User instructor, String content) {
        this.submission = submission;
        this.instructor = instructor;
        this.content = content;
    }

    public Long getId() { return id; }
    public Submission getSubmission() { return submission; }
    public User getInstructor() { return instructor; }
    public String getContent() { return content; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }

    public void update(User instructor, String content) {
        this.instructor = instructor;
        this.content = content;
        this.updatedAt = Instant.now();
    }
}