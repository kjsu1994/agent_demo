package com.academy.storage;

import com.academy.common.ApiException;
import com.academy.domain.assignment.AssignmentAttachment;
import com.academy.domain.assignment.AssignmentAttachmentRepository;
import com.academy.domain.submission.SubmissionFile;
import com.academy.domain.submission.SubmissionFileRepository;
import org.springframework.core.io.InputStreamResource;
import org.springframework.http.CacheControl;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.nio.charset.StandardCharsets;
import java.util.concurrent.TimeUnit;

@RestController
@RequestMapping("/api/files")
public class FileStreamController {

    private final SubmissionFileRepository submissionFileRepository;
    private final AssignmentAttachmentRepository assignmentAttachmentRepository;
    private final ObjectStorageService storageService;

    public FileStreamController(
            SubmissionFileRepository submissionFileRepository,
            AssignmentAttachmentRepository assignmentAttachmentRepository,
            ObjectStorageService storageService
    ) {
        this.submissionFileRepository = submissionFileRepository;
        this.assignmentAttachmentRepository = assignmentAttachmentRepository;
        this.storageService = storageService;
    }

    @GetMapping("/submission/{fileId}/preview")
    public ResponseEntity<InputStreamResource> previewSubmissionFile(@PathVariable Long fileId) {
        SubmissionFile file = submissionFileRepository.findById(fileId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "파일을 찾을 수 없습니다."));

        String key;
        String contentType;
        if (file.getPreviewPdfKey() != null && !file.getPreviewPdfKey().isBlank()) {
            key = file.getPreviewPdfKey();
            contentType = MediaType.APPLICATION_PDF_VALUE;
        } else {
            key = file.getOriginalKey();
            contentType = file.getContentType();
        }

        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(contentType))
                .cacheControl(CacheControl.maxAge(5, TimeUnit.MINUTES))
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.inline()
                        .filename(file.getOriginalName(), StandardCharsets.UTF_8).build().toString())
                .body(new InputStreamResource(storageService.getObject(key)));
    }

    @GetMapping("/submission/{fileId}/thumbnail")
    public ResponseEntity<InputStreamResource> thumbnailSubmissionFile(@PathVariable Long fileId) {
        SubmissionFile file = submissionFileRepository.findById(fileId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "파일을 찾을 수 없습니다."));
        if (file.getThumbnailKey() == null || file.getThumbnailKey().isBlank()) {
            throw new ApiException(HttpStatus.NOT_FOUND, "썸네일이 아직 준비되지 않았습니다.");
        }

        return ResponseEntity.ok()
                .contentType(MediaType.IMAGE_PNG)
                .cacheControl(CacheControl.maxAge(10, TimeUnit.MINUTES))
                .body(new InputStreamResource(storageService.getObject(file.getThumbnailKey())));
    }

    @GetMapping("/submission/{fileId}/download")
    public ResponseEntity<InputStreamResource> downloadSubmissionFile(@PathVariable Long fileId) {
        SubmissionFile file = submissionFileRepository.findById(fileId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "파일을 찾을 수 없습니다."));

        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(file.getContentType()))
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment()
                        .filename(file.getOriginalName(), StandardCharsets.UTF_8).build().toString())
                .body(new InputStreamResource(storageService.getObject(file.getOriginalKey())));
    }

    @GetMapping("/assignment/{attachmentId}/download")
    public ResponseEntity<InputStreamResource> downloadAssignmentAttachment(@PathVariable Long attachmentId) {
        AssignmentAttachment att = assignmentAttachmentRepository.findById(attachmentId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "참고자료를 찾을 수 없습니다."));

        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(att.getContentType()))
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment()
                        .filename(att.getOriginalName(), StandardCharsets.UTF_8).build().toString())
                .body(new InputStreamResource(storageService.getObject(att.getObjectKey())));
    }
}