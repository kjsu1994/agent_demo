package com.academy.domain.assignment;

import jakarta.persistence.*;

@Entity
@Table(name = "assignment_attachments")
public class AssignmentAttachment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "assignment_id")
    private Assignment assignment;

    @Column(nullable = false)
    private String originalName;

    @Column(nullable = false)
    private String objectKey;

    @Column(nullable = false)
    private String contentType;

    @Column(nullable = false)
    private long fileSize;

    protected AssignmentAttachment() {}

    public AssignmentAttachment(Assignment assignment, String originalName, String objectKey, String contentType, long fileSize) {
        this.assignment = assignment;
        this.originalName = originalName;
        this.objectKey = objectKey;
        this.contentType = contentType;
        this.fileSize = fileSize;
    }

    public Long getId() { return id; }
    public Assignment getAssignment() { return assignment; }
    public String getOriginalName() { return originalName; }
    public String getObjectKey() { return objectKey; }
    public String getContentType() { return contentType; }
    public long getFileSize() { return fileSize; }
}