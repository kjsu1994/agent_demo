package com.academy.domain.feedback;

import com.academy.common.ApiException;
import com.academy.domain.comment.Comment;
import com.academy.domain.comment.CommentRepository;
import com.academy.domain.submission.ReviewStatus;
import com.academy.domain.submission.Submission;
import com.academy.domain.submission.SubmissionRepository;
import com.academy.domain.user.AcademyUserDetails;
import com.academy.domain.user.User;
import com.academy.domain.user.UserRepository;
import com.academy.domain.user.UserRole;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.List;

@RestController
@RequestMapping("/api/submissions/{submissionId}")
public class FeedbackCommentController {

    private final SubmissionRepository submissionRepository;
    private final InstructorFeedbackRepository feedbackRepository;
    private final CommentRepository commentRepository;
    private final UserRepository userRepository;

    public FeedbackCommentController(
            SubmissionRepository submissionRepository,
            InstructorFeedbackRepository feedbackRepository,
            CommentRepository commentRepository,
            UserRepository userRepository
    ) {
        this.submissionRepository = submissionRepository;
        this.feedbackRepository = feedbackRepository;
        this.commentRepository = commentRepository;
        this.userRepository = userRepository;
    }

    public record FeedbackRequest(
            @NotBlank(message = "강사 피드백 내용을 입력해 주세요.") String content,
            ReviewStatus reviewStatus,
            Boolean pinned
    ) {}

    public record FeedbackResponse(
            Long id,
            String instructorName,
            String content,
            ReviewStatus reviewStatus,
            boolean pinned,
            Instant updatedAt
    ) {}

    public record CommentRequest(
            @NotBlank(message = "댓글 내용을 입력해 주세요.") String content
    ) {}

    public record CommentResponse(
            Long id,
            Long authorId,
            String authorName,
            UserRole authorRole,
            String content,
            Instant createdAt
    ) {}

    @PutMapping("/feedback")
    @PreAuthorize("hasAnyRole('INSTRUCTOR', 'ADMIN')")
    @Transactional
    public FeedbackResponse upsertFeedback(
            @PathVariable Long submissionId,
            @Valid @RequestBody FeedbackRequest req,
            @AuthenticationPrincipal AcademyUserDetails principal
    ) {
        Submission submission = submissionRepository.findById(submissionId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "제출물을 찾을 수 없습니다."));
        User instructor = userRepository.findById(principal.getId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "강사 계정을 찾을 수 없습니다."));

        InstructorFeedback fb = feedbackRepository.findBySubmissionId(submissionId)
                .map(existing -> {
                    existing.update(instructor, req.content().trim());
                    return existing;
                })
                .orElseGet(() -> new InstructorFeedback(submission, instructor, req.content().trim()));
        fb = feedbackRepository.save(fb);

        submission.setReviewStatus(req.reviewStatus() != null ? req.reviewStatus() : ReviewStatus.FEEDBACK_DONE);
        if (req.pinned() != null) {
            submission.setPinned(req.pinned());
        }
        submissionRepository.save(submission);

        return new FeedbackResponse(
                fb.getId(),
                instructor.getName(),
                fb.getContent(),
                submission.getReviewStatus(),
                submission.isPinned(),
                fb.getUpdatedAt()
        );
    }

    @GetMapping("/comments")
    @Transactional(readOnly = true)
    public List<CommentResponse> listComments(@PathVariable Long submissionId) {
        return commentRepository.findBySubmissionIdOrderByCreatedAtAsc(submissionId).stream()
                .map(c -> new CommentResponse(
                        c.getId(),
                        c.getAuthor().getId(),
                        c.getAuthor().getName(),
                        c.getAuthor().getRole(),
                        c.getContent(),
                        c.getCreatedAt()
                ))
                .toList();
    }

    @PostMapping("/comments")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public CommentResponse addComment(
            @PathVariable Long submissionId,
            @Valid @RequestBody CommentRequest req,
            @AuthenticationPrincipal AcademyUserDetails principal
    ) {
        Submission submission = submissionRepository.findById(submissionId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "제출물을 찾을 수 없습니다."));
        User author = userRepository.findById(principal.getId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "사용자를 찾을 수 없습니다."));

        Comment saved = commentRepository.save(new Comment(submission, author, req.content().trim()));
        return new CommentResponse(
                saved.getId(),
                author.getId(),
                author.getName(),
                author.getRole(),
                saved.getContent(),
                saved.getCreatedAt()
        );
    }

    @DeleteMapping("/comments/{commentId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void deleteComment(
            @PathVariable Long submissionId,
            @PathVariable Long commentId,
            @AuthenticationPrincipal AcademyUserDetails principal
    ) {
        Comment comment = commentRepository.findById(commentId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "댓글을 찾을 수 없습니다."));
        if (!principal.isInstructorOrAdmin() && !comment.getAuthor().getId().equals(principal.getId())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "본인의 댓글만 삭제할 수 있습니다.");
        }
        commentRepository.delete(comment);
    }
}