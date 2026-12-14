package com.academy.domain.assignment;

import com.academy.common.ApiException;
import com.academy.domain.category.AssignmentCategory;
import com.academy.domain.category.AssignmentCategoryRepository;
import com.academy.domain.submission.SubmissionRepository;
import com.academy.domain.user.AcademyUserDetails;
import com.academy.domain.user.User;
import com.academy.domain.user.UserRepository;
import com.academy.storage.ObjectStorageService;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/assignments")
public class AssignmentController {

    private final AssignmentRepository assignmentRepository;
    private final AssignmentCategoryRepository categoryRepository;
    private final UserRepository userRepository;
    private final SubmissionRepository submissionRepository;
    private final ObjectStorageService storageService;

    public AssignmentController(
            AssignmentRepository assignmentRepository,
            AssignmentCategoryRepository categoryRepository,
            UserRepository userRepository,
            SubmissionRepository submissionRepository,
            ObjectStorageService storageService
    ) {
        this.assignmentRepository = assignmentRepository;
        this.categoryRepository = categoryRepository;
        this.userRepository = userRepository;
        this.submissionRepository = submissionRepository;
        this.storageService = storageService;
    }

    public record AttachmentDto(Long id, String originalName, String contentType, long fileSize, String downloadUrl) {}

    public record AssignmentResponse(
            Long id,
            Long categoryId,
            String categoryName,
            String categorySlug,
            String authorName,
            String title,
            String description,
            Instant dueAt,
            AssignmentStatus status,
            Instant createdAt,
            long submissionCount,
            boolean mySubmitted,
            List<AttachmentDto> attachments
    ) {}

    @GetMapping
    @Transactional(readOnly = true)
    public List<AssignmentResponse> list(
            @RequestParam(required = false) String category,
            @AuthenticationPrincipal AcademyUserDetails principal
    ) {
        List<Assignment> assignments = (category != null && !category.isBlank())
                ? assignmentRepository.findByCategorySlugOrderByCreatedAtDesc(category)
                : assignmentRepository.findAllByOrderByCreatedAtDesc();

        return assignments.stream().map(a -> toResponse(a, principal.getId())).toList();
    }

    @GetMapping("/{id}")
    @Transactional(readOnly = true)
    public AssignmentResponse getOne(
            @PathVariable Long id,
            @AuthenticationPrincipal AcademyUserDetails principal
    ) {
        Assignment a = assignmentRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "과제를 찾을 수 없습니다."));
        return toResponse(a, principal.getId());
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasAnyRole('INSTRUCTOR', 'ADMIN')")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public AssignmentResponse create(
            @RequestParam Long categoryId,
            @RequestParam String title,
            @RequestParam String description,
            @RequestParam(required = false) String dueAt,
            @RequestPart(value = "files", required = false) List<MultipartFile> files,
            @AuthenticationPrincipal AcademyUserDetails principal
    ) throws IOException {
        if (title == null || title.isBlank()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "과제 제목을 입력해 주세요.");
        }
        AssignmentCategory category = categoryRepository.findById(categoryId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "과제 중메뉴를 찾을 수 없습니다."));
        User author = userRepository.findById(principal.getId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "사용자를 찾을 수 없습니다."));

        Instant parsedDueAt = (dueAt != null && !dueAt.isBlank()) ? Instant.parse(dueAt) : null;
        Assignment assignment = new Assignment(category, author, title.trim(), description != null ? description.trim() : "", parsedDueAt);
        assignment = assignmentRepository.save(assignment);

        if (files != null) {
            for (MultipartFile mf : files) {
                if (mf.isEmpty()) continue;
                String origName = mf.getOriginalFilename() != null ? mf.getOriginalFilename() : "file";
                String key = "assignments/" + assignment.getId() + "/" + UUID.randomUUID() + "_" + sanitize(origName);
                String ct = mf.getContentType() != null ? mf.getContentType() : "application/octet-stream";
                storageService.putObject(key, mf.getInputStream(), mf.getSize(), ct);
                assignment.getAttachments().add(new AssignmentAttachment(assignment, origName, key, ct, mf.getSize()));
            }
            assignment = assignmentRepository.save(assignment);
        }

        return toResponse(assignment, principal.getId());
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAnyRole('INSTRUCTOR', 'ADMIN')")
    @Transactional
    public AssignmentResponse updateStatus(
            @PathVariable Long id,
            @RequestParam AssignmentStatus status,
            @AuthenticationPrincipal AcademyUserDetails principal
    ) {
        Assignment assignment = assignmentRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "과제를 찾을 수 없습니다."));
        assignment.update(null, null, null, assignment.getDueAt(), status);
        return toResponse(assignmentRepository.save(assignment), principal.getId());
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('INSTRUCTOR', 'ADMIN')")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void delete(@PathVariable Long id) {
        Assignment assignment = assignmentRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "과제를 찾을 수 없습니다."));
        assignment.getAttachments().forEach(att -> storageService.deleteObject(att.getObjectKey()));
        assignmentRepository.delete(assignment);
    }

    private AssignmentResponse toResponse(Assignment a, Long currentUserId) {
        List<AttachmentDto> atts = a.getAttachments().stream()
                .map(att -> new AttachmentDto(
                        att.getId(),
                        att.getOriginalName(),
                        att.getContentType(),
                        att.getFileSize(),
                        "/api/files/assignment/" + att.getId() + "/download"
                ))
                .toList();

        return new AssignmentResponse(
                a.getId(),
                a.getCategory().getId(),
                a.getCategory().getName(),
                a.getCategory().getSlug(),
                a.getAuthor().getName(),
                a.getTitle(),
                a.getDescription(),
                a.getDueAt(),
                a.getStatus(),
                a.getCreatedAt(),
                submissionRepository.countByAssignmentId(a.getId()),
                submissionRepository.existsByAssignmentIdAndStudentId(a.getId(), currentUserId),
                atts
        );
    }

    private String sanitize(String name) {
        return name.replaceAll("[^a-zA-Z0-9._-]", "_");
    }
}