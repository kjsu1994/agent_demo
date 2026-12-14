package com.academy.storage;

import com.academy.config.AppProperties;
import com.academy.domain.submission.PreviewStatus;
import com.academy.domain.submission.Submission;
import com.academy.domain.submission.SubmissionFile;
import com.academy.domain.submission.SubmissionFileRepository;
import com.academy.domain.submission.SubmissionRepository;
import net.coobird.thumbnailator.Thumbnails;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.rendering.ImageType;
import org.apache.pdfbox.rendering.PDFRenderer;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.MediaType;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestClient;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.util.Locale;
import java.util.Set;

@Service
public class DocumentPreviewService {

    private static final Logger log = LoggerFactory.getLogger(DocumentPreviewService.class);

    private static final Set<String> IMAGE_EXTS = Set.of("png", "jpg", "jpeg", "webp", "gif", "bmp");
    private static final Set<String> OFFICE_EXTS = Set.of("doc", "docx", "ppt", "pptx", "xls", "xlsx", "odt", "odp", "ods", "rtf", "txt");

    private final ObjectStorageService storageService;
    private final SubmissionFileRepository fileRepository;
    private final SubmissionRepository submissionRepository;
    private final AppProperties appProperties;
    private final RestClient restClient;

    public DocumentPreviewService(
            ObjectStorageService storageService,
            SubmissionFileRepository fileRepository,
            SubmissionRepository submissionRepository,
            AppProperties appProperties
    ) {
        this.storageService = storageService;
        this.fileRepository = fileRepository;
        this.submissionRepository = submissionRepository;
        this.appProperties = appProperties;
        this.restClient = RestClient.builder().build();
    }

    @Async("previewTaskExecutor")
    public void processAsync(Long submissionFileId) {
        processSync(submissionFileId);
    }

    @Transactional
    public void processSync(Long submissionFileId) {
        SubmissionFile file = fileRepository.findById(submissionFileId).orElse(null);
        if (file == null) return;

        String ext = extractExtension(file.getOriginalName());
        String contentType = file.getContentType() != null ? file.getContentType().toLowerCase(Locale.ROOT) : "";

        try {
            byte[] originalBytes = storageService.getBytes(file.getOriginalKey());

            if (contentType.startsWith("image/") || IMAGE_EXTS.contains(ext)) {
                byte[] thumbBytes = generateImageThumbnail(originalBytes);
                String thumbKey = "thumbnails/" + file.getSubmission().getId() + "/" + file.getId() + ".png";
                storageService.putBytes(thumbKey, thumbBytes, "image/png");
                file.markReady(null, thumbKey);
                updateSubmissionThumbIfEmpty(file.getSubmission(), thumbKey);
            } else if ("pdf".equals(ext) || contentType.contains("pdf")) {
                byte[] thumbBytes = renderPdfFirstPageThumbnail(originalBytes);
                String thumbKey = "thumbnails/" + file.getSubmission().getId() + "/" + file.getId() + ".png";
                storageService.putBytes(thumbKey, thumbBytes, "image/png");
                file.markReady(file.getOriginalKey(), thumbKey);
                updateSubmissionThumbIfEmpty(file.getSubmission(), thumbKey);
            } else if (OFFICE_EXTS.contains(ext)) {
                String gotenbergUrl = appProperties.gotenberg() != null ? appProperties.gotenberg().url() : null;
                if (gotenbergUrl == null || gotenbergUrl.isBlank()) {
                    file.markStatus(PreviewStatus.UNSUPPORTED);
                } else {
                    byte[] pdfBytes = convertOfficeToPdf(gotenbergUrl, file.getOriginalName(), originalBytes);
                    String pdfKey = "previews/" + file.getSubmission().getId() + "/" + file.getId() + ".pdf";
                    storageService.putBytes(pdfKey, pdfBytes, "application/pdf");

                    byte[] thumbBytes = renderPdfFirstPageThumbnail(pdfBytes);
                    String thumbKey = "thumbnails/" + file.getSubmission().getId() + "/" + file.getId() + ".png";
                    storageService.putBytes(thumbKey, thumbBytes, "image/png");

                    file.markReady(pdfKey, thumbKey);
                    updateSubmissionThumbIfEmpty(file.getSubmission(), thumbKey);
                }
            } else {
                file.markStatus(PreviewStatus.UNSUPPORTED);
            }
        } catch (Exception e) {
            log.error("미리보기/썸네일 생성 실패 (fileId={}, name={}): {}", file.getId(), file.getOriginalName(), e.getMessage());
            file.markStatus(PreviewStatus.FAILED);
        }

        fileRepository.save(file);
    }

    private void updateSubmissionThumbIfEmpty(Submission submission, String thumbKey) {
        if (submission.getThumbnailKey() == null || submission.getThumbnailKey().isBlank()) {
            submission.setThumbnailKey(thumbKey);
            submissionRepository.save(submission);
        }
    }

    public byte[] generateImageThumbnail(byte[] imageBytes) throws Exception {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        Thumbnails.of(new ByteArrayInputStream(imageBytes))
                .size(640, 480)
                .outputFormat("png")
                .toOutputStream(out);
        return out.toByteArray();
    }

    public byte[] renderPdfFirstPageThumbnail(byte[] pdfBytes) throws Exception {
        try (PDDocument doc = Loader.loadPDF(pdfBytes)) {
            PDFRenderer renderer = new PDFRenderer(doc);
            BufferedImage pageImage = renderer.renderImageWithDPI(0, 130, ImageType.RGB);
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            Thumbnails.of(pageImage)
                    .size(640, 480)
                    .outputFormat("png")
                    .toOutputStream(out);
            return out.toByteArray();
        }
    }

    private byte[] convertOfficeToPdf(String gotenbergBaseUrl, String filename, byte[] bytes) {
        String endpoint = gotenbergBaseUrl.replaceAll("/+$", "") + "/forms/libreoffice/convert";
        MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();
        ByteArrayResource resource = new ByteArrayResource(bytes) {
            @Override
            public String getFilename() {
                return filename;
            }
        };
        body.add("files", resource);

        byte[] result = restClient.post()
                .uri(endpoint)
                .contentType(MediaType.MULTIPART_FORM_DATA)
                .body(body)
                .retrieve()
                .body(byte[].class);

        if (result == null || result.length == 0) {
            throw new IllegalStateException("Gotenberg PDF 변환 결과가 비어 있습니다.");
        }
        return result;
    }

    private String extractExtension(String filename) {
        if (filename == null) return "";
        int idx = filename.lastIndexOf('.');
        if (idx < 0 || idx == filename.length() - 1) return "";
        return filename.substring(idx + 1).toLowerCase(Locale.ROOT);
    }
}