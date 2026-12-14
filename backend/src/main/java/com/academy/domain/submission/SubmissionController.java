package com.academy.domain.submission;

import com.academy.common.ApiException;
import com.academy.domain.assignment.Assignment;
import com.academy.domain.assignment.AssignmentRepository;
import com.academy.domain.comment.CommentRepository;
import com.academy.domain.feedback.InstructorFeedback;
import com.academy.domain.feedback.InstructorFeedbackRepository;
import com.academy.domain.user.AcademyUserDetails;
import com.academy.domain.user.User;
import com.academy.domain.user.UserRepository;
import com.academy.storage.DocumentPreviewService;
import com.academy.storage.ObjectStorageService;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
public class SubmissionController {

    private final SubmissionRepository submissionRepository;
    private final AssignmentRepository assignmentRepository;
    private final UserRepository userRepository;
    private final InstructorFeedbackRepository feedbackRepository;
    private final CommentRepository commentRepository;
    private final ObjectStorageService storageService;
    private final DocumentPreviewService previewService;

    public SubmissionController(
            SubmissionRepository submissionRepository,
            AssignmentRepository assignmentRepository,
            UserRepository userRepository,
            InstructorFeedbackRepository feedbackRepository,
            CommentRepository commentRepository,
            ObjectStorageService storageService,
            DocumentPreviewService previewService
    ) {
        this.submissionRepository = submissionRepository;
        this.assignmentRepository = assignmentRepository;
        this.userRepository = userRepository;
        this.feedbackRepository = feedbackRepository;
        this.commentRepository = commentRepository;
        this.storageService = storageService;
        this.previewService = previewService;
    }

    public record SubmissionFileDto(
            Long id,
            String originalName,
            String contentType,
            long fileSize,
            PreviewStatus previewStatus,
            String viewerType,
            String previewUrl,
            String thumbnailUrl,
            String downloadUrl
    ) {}

    public record FeedbackSummaryDto(
            Long id,
            String instructorName,
            String content,
            Instant updatedAt
    ) {}

    public record SubmissionResponse(
            Long id,
            Long assignmentId,
            String assignmentTitle,
            String categoryName,
            Long studentId,
            String studentName,
            String title,
            String summary,
            boolean pinned,
            ReviewStatus reviewStatus,
            String thumbnailUrl,
            int fileCount,
            long commentCount,
            Instant createdAt,
            Instant updatedAt,
            FeedbackSummaryDto officialFeedback,
            List<SubmissionFileDto> files
    ) {}

    @GetMapping("/api/assignments/{assignmentId}/submissions")
    @Transactional(readOnly = true)
    public List<SubmissionResponse> listByAssignment(@PathVariable Long assignmentId) {
        if (!assignmentRepository.existsById(assignmentId)) {
            throw new ApiException(HttpStatus.NOT_FOUND, "과제를 찾을 수 없습니다.");
        }
        return submissionRepository.findByAssignmentIdOrderByPinnedDescCreatedAtDesc(assignmentId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @GetMapping("/api/submissions/mine")
    @Transactional(readOnly = true)
    public List<SubmissionResponse> mySubmissions(@AuthenticationPrincipal AcademyUserDetails principal) {
        return submissionRepository.findByStudentIdOrderByCreatedAtDesc(principal.getId())
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @GetMapping("/api/submissions/{id}")
    @Transactional(readOnly = true)
    public SubmissionResponse getOne(@PathVariable Long id) {
        Submission sub = submissionRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "제출물을 찾을 수 없습니다."));
        return toResponse(sub);
    }

    @GetMapping("/api/submissions/compare")
    @Transactional(readOnly = true)
    public List<SubmissionResponse> compare(@RequestParam List<Long> ids) {
        if (ids == null || ids.isEmpty() || ids.size() > 4) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "비교할 제출물 ID를 1~4개 지정해 주세요.");
        }
        Map<Long, Submission> byId = submissionRepository.findByIdIn(ids).stream()
                .collect(java.util.stream.Collectors.toMap(Submission::getId, s -> s));
        List<SubmissionResponse> ordered = new ArrayList<>();
        for (Long id : ids) {
            Submission s = byId.get(id);
            if (s != null) ordered.add(toResponse(s));
        }
        return ordered;
    }

    @PostMapping(value = "/api/assignments/{assignmentId}/submissions", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public SubmissionResponse create(
            @PathVariable Long assignmentId,
            @RequestParam String title,
            @RequestParam(required = false) String summary,
            @RequestPart("files") List<MultipartFile> files,
            @AuthenticationPrincipal AcademyUserDetails principal
    ) throws IOException {
        if (title == null || title.isBlank()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "제출물 제목을 입력해 주세요.");
        }
        if (files == null || files.stream().allMatch(MultipartFile::isEmpty)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "최소 1개 이상의 파일을 첨부해 주세요.");
        }

        Assignment assignment = assignmentRepository.findById(assignmentId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "과제를 찾을 수 없습니다."));
        User student = userRepository.findById(principal.getId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "사용자를 찾을 수 없습니다."));

        Submission submission = submissionRepository.save(
                new Submission(assignment, student, title.trim(), summary != null ? summary.trim() : "")
        );

        List<Long> createdFileIds = new ArrayList<>();
        int order = 0;
        for (MultipartFile mf : files) {
            if (mf.isEmpty()) continue;
            String origName = mf.getOriginalFilename() != null ? mf.getOriginalFilename() : ("file_" + order);
            String key = "submissions/" + submission.getId() + "/" + UUID.randomUUID() + "_" + sanitize(origName);
            String ct = mf.getContentType() != null ? mf.getContentType() : "application/octet-stream";
            storageService.putObject(key, mf.getInputStream(), mf.getSize(), ct);

            SubmissionFile sf = new SubmissionFile(submission, origName, key, ct, mf.getSize(), order++);
            submission.getFiles().add(sf);
        }

        submission = submissionRepository.saveAndFlush(submission);
        for (SubmissionFile sf : submission.getFiles()) {
            createdFileIds.add(sf.getId());
        }

        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    createdFileIds.forEach(previewService::processAsync);
                }
            });
        } else {
            createdFileIds.forEach(previewService::processAsync);
        }

        return toResponse(submission);
    }

    @PatchMapping("/api/submissions/{id}/pin")
    @PreAuthorize("hasAnyRole('INSTRUCTOR', 'ADMIN')")
    @Transactional
    public SubmissionResponse togglePin(@PathVariable Long id, @RequestParam(required = false) Boolean pinned) {
        Submission sub = submissionRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "제출물을 찾을 수 없습니다."));
        boolean next = (pinned != null) ? pinned : !sub.isPinned();
        sub.setPinned(next);
        return toResponse(submissionRepository.save(sub));
    }

    @DeleteMapping("/api/submissions/{id}")
    @Transactional
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id, @AuthenticationPrincipal AcademyUserDetails principal) {
        Submission sub = submissionRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "제출물을 찾을 수 없습니다."));
        if (!principal.isInstructorOrAdmin() && !sub.getStudent().getId().equals(principal.getId())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "본인의 제출물만 삭제할 수 있습니다.");
        }
        feedbackRepository.deleteBySubmissionId(id);
        commentRepository.deleteBySubmissionId(id);
        for (SubmissionFile f : sub.getFiles()) {
            storageService.deleteObject(f.getOriginalKey());
            storageService.deleteObject(f.getPreviewPdfKey());
            storageService.deleteObject(f.getThumbnailKey());
        }
        submissionRepository.delete(sub);
    }

    private SubmissionResponse toResponse(Submission s) {
        InstructorFeedback fb = feedbackRepository.findBySubmissionId(s.getId()).orElse(null);
        FeedbackSummaryDto fbDto = fb != null
                ? new FeedbackSummaryDto(fb.getId(), fb.getInstructor().getName(), fb.getContent(), fb.getUpdatedAt())
                : null;

        List<SubmissionFileDto> fileDtos = s.getFiles().stream().map(f -> {
            String viewerType = resolveViewerType(f);
            String previewUrl = "IMAGE".equals(viewerType) || "PDF".equals(viewerType)
                    ? "/api/files/submission/" + f.getId() + "/preview"
                    : null;
            String thumbUrl = f.getThumbnailKey() != null
                    ? "/api/files/submission/" + f.getId() + "/thumbnail"
                    : null;
            return new SubmissionFileDto(
                    f.getId(),
                    f.getOriginalName(),
                    f.getContentType(),
                    f.getFileSize(),
                    f.getPreviewStatus(),
                    viewerType,
                    previewUrl,
                    thumbUrl,
                    "/api/files/submission/" + f.getId() + "/download"
            );
        }).toList();

        String mainThumbUrl = fileDtos.stream()
                .map(SubmissionFileDto::thumbnailUrl)
                .filter(u -> u != null && !u.isBlank())
                .findFirst()
                .orElse(null);

        return new SubmissionResponse(
                s.getId(),
                s.getAssignment().getId(),
                s.getAssignment().getTitle(),
                s.getAssignment().getCategory().getName(),
                s.getStudent().getId(),
                s.getStudent().getName(),
                s.getTitle(),
                s.getSummary(),
                s.isPinned(),
                s.getReviewStatus(),
                mainThumbUrl,
                fileDtos.size(),
                commentRepository.countBySubmissionId(s.getId()),
                s.getCreatedAt(),
                s.getUpdatedAt(),
                fbDto,
                fileDtos
        );
    }

    private String resolveViewerType(SubmissionFile f) {
        String ct = f.getContentType() != null ? f.getContentType().toLowerCase() : "";
        String lowerName = f.getOriginalName().toLowerCase();
        if (ct.startsWith("image/") || lowerName.matches(".*\\.(png|jpg|jpeg|webp|gif|bmp)$")) {
            return "IMAGE";
        }
        if (f.getPreviewPdfKey() != null || ct.contains("pdf") || lowerName.endsWith(".pdf")) {
            return "PDF";
        }
        return "DOWNLOAD_ONLY";
    }

    private String sanitize(String name) {
        return name.replaceAll("[^a-zA-Z0-9._-]", "_");
    }
}