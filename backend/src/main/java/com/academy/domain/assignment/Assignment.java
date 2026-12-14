package com.academy.domain.assignment;

import com.academy.domain.category.AssignmentCategory;
import com.academy.domain.user.User;
import jakarta.persistence.*;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "assignments")
public class Assignment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "category_id")
    private AssignmentCategory category;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "author_id")
    private User author;

    @Column(nullable = false, length = 200)
    private String title;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String description;

    private Instant dueAt;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private AssignmentStatus status = AssignmentStatus.OPEN;

    @Column(nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    @OneToMany(mappedBy = "assignment", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<AssignmentAttachment> attachments = new ArrayList<>();

    protected Assignment() {}

    public Assignment(AssignmentCategory category, User author, String title, String description, Instant dueAt) {
        this.category = category;
        this.author = author;
        this.title = title;
        this.description = description;
        this.dueAt = dueAt;
    }

    public Long getId() { return id; }
    public AssignmentCategory getCategory() { return category; }
    public User getAuthor() { return author; }
    public String getTitle() { return title; }
    public String getDescription() { return description; }
    public Instant getDueAt() { return dueAt; }
    public AssignmentStatus getStatus() { return status; }
    public Instant getCreatedAt() { return createdAt; }
    public List<AssignmentAttachment> getAttachments() { return attachments; }

    public void update(AssignmentCategory category, String title, String description, Instant dueAt, AssignmentStatus status) {
        if (category != null) this.category = category;
        if (title != null && !title.isBlank()) this.title = title.trim();
        if (description != null) this.description = description.trim();
        this.dueAt = dueAt;
        if (status != null) this.status = status;
    }
}