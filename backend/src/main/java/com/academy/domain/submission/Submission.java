package com.academy.domain.submission;

import com.academy.domain.assignment.Assignment;
import com.academy.domain.user.User;
import jakarta.persistence.*;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "submissions")
public class Submission {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "assignment_id")
    private Assignment assignment;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "student_id")
    private User student;

    @Column(nullable = false, length = 200)
    private String title;

    @Column(columnDefinition = "TEXT")
    private String summary;

    @Column(nullable = false)
    private boolean pinned = false;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private ReviewStatus reviewStatus = ReviewStatus.PENDING;

    private String thumbnailKey;

    @Column(nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    @Column(nullable = false)
    private Instant updatedAt = Instant.now();

    @OneToMany(mappedBy = "submission", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("sortOrder ASC, id ASC")
    private List<SubmissionFile> files = new ArrayList<>();

    protected Submission() {}

    public Submission(Assignment assignment, User student, String title, String summary) {
        this.assignment = assignment;
        this.student = student;
        this.title = title;
        this.summary = summary;
    }

    public Long getId() { return id; }
    public Assignment getAssignment() { return assignment; }
    public User getStudent() { return student; }
    public String getTitle() { return title; }
    public String getSummary() { return summary; }
    public boolean isPinned() { return pinned; }
    public ReviewStatus getReviewStatus() { return reviewStatus; }
    public String getThumbnailKey() { return thumbnailKey; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
    public List<SubmissionFile> getFiles() { return files; }

    public void setPinned(boolean pinned) {
        this.pinned = pinned;
        this.updatedAt = Instant.now();
    }

    public void setReviewStatus(ReviewStatus reviewStatus) {
        this.reviewStatus = reviewStatus;
        this.updatedAt = Instant.now();
    }

    public void setThumbnailKey(String thumbnailKey) {
        this.thumbnailKey = thumbnailKey;
    }

    public void updateMeta(String title, String summary) {
        if (title != null && !title.isBlank()) this.title = title.trim();
        if (summary != null) this.summary = summary.trim();
        this.updatedAt = Instant.now();
    }
}