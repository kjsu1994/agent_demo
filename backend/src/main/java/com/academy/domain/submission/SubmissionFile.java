package com.academy.domain.submission;

import jakarta.persistence.*;

@Entity
@Table(name = "submission_files")
public class SubmissionFile {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "submission_id")
    private Submission submission;

    @Column(nullable = false)
    private String originalName;

    @Column(nullable = false)
    private String originalKey;

    private String previewPdfKey;

    private String thumbnailKey;

    @Column(nullable = false)
    private String contentType;

    @Column(nullable = false)
    private long fileSize;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private PreviewStatus previewStatus = PreviewStatus.PROCESSING;

    @Column(nullable = false)
    private int sortOrder = 0;

    protected SubmissionFile() {}

    public SubmissionFile(
            Submission submission,
            String originalName,
            String originalKey,
            String contentType,
            long fileSize,
            int sortOrder
    ) {
        this.submission = submission;
        this.originalName = originalName;
        this.originalKey = originalKey;
        this.contentType = contentType;
        this.fileSize = fileSize;
        this.sortOrder = sortOrder;
    }

    public Long getId() { return id; }
    public Submission getSubmission() { return submission; }
    public String getOriginalName() { return originalName; }
    public String getOriginalKey() { return originalKey; }
    public String getPreviewPdfKey() { return previewPdfKey; }
    public String getThumbnailKey() { return thumbnailKey; }
    public String getContentType() { return contentType; }
    public long getFileSize() { return fileSize; }
    public PreviewStatus getPreviewStatus() { return previewStatus; }
    public int getSortOrder() { return sortOrder; }

    public void markReady(String previewPdfKey, String thumbnailKey) {
        this.previewPdfKey = previewPdfKey;
        this.thumbnailKey = thumbnailKey;
        this.previewStatus = PreviewStatus.READY;
    }

    public void markStatus(PreviewStatus status) {
        this.previewStatus = status;
    }
}