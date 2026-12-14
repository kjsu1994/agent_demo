package com.academy.common;

import com.academy.config.AppProperties;
import com.academy.domain.assignment.Assignment;
import com.academy.domain.assignment.AssignmentRepository;
import com.academy.domain.category.AssignmentCategory;
import com.academy.domain.category.AssignmentCategoryRepository;
import com.academy.domain.comment.Comment;
import com.academy.domain.comment.CommentRepository;
import com.academy.domain.feedback.InstructorFeedback;
import com.academy.domain.feedback.InstructorFeedbackRepository;
import com.academy.domain.submission.*;
import com.academy.domain.user.ApprovalStatus;
import com.academy.domain.user.User;
import com.academy.domain.user.UserRepository;
import com.academy.domain.user.UserRole;
import com.academy.storage.DocumentPreviewService;
import com.academy.storage.ObjectStorageService;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.common.PDRectangle;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.apache.pdfbox.pdmodel.font.Standard14Fonts;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import javax.imageio.ImageIO;
import java.awt.*;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.time.Instant;
import java.time.temporal.ChronoUnit;

@Component
public class SeedDataRunner implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(SeedDataRunner.class);

    private final AppProperties props;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final AssignmentCategoryRepository categoryRepository;
    private final AssignmentRepository assignmentRepository;
    private final SubmissionRepository submissionRepository;
    private final InstructorFeedbackRepository feedbackRepository;
    private final CommentRepository commentRepository;
    private final ObjectStorageService storageService;
    private final DocumentPreviewService previewService;

    public SeedDataRunner(
            AppProperties props,
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            AssignmentCategoryRepository categoryRepository,
            AssignmentRepository assignmentRepository,
            SubmissionRepository submissionRepository,
            InstructorFeedbackRepository feedbackRepository,
            CommentRepository commentRepository,
            ObjectStorageService storageService,
            DocumentPreviewService previewService
    ) {
        this.props = props;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.categoryRepository = categoryRepository;
        this.assignmentRepository = assignmentRepository;
        this.submissionRepository = submissionRepository;
        this.feedbackRepository = feedbackRepository;
        this.commentRepository = commentRepository;
        this.storageService = storageService;
        this.previewService = previewService;
    }

    @Override
    public void run(String... args) {
        String adminEmail = props.admin().email().trim().toLowerCase();
        User instructor = userRepository.findByEmailIgnoreCase(adminEmail).orElseGet(() -> {
            User u = new User(
                    adminEmail,
                    passwordEncoder.encode(props.admin().password()),
                    props.admin().name(),
                    UserRole.INSTRUCTOR,
                    ApprovalStatus.APPROVED
            );
            log.info("초기 강사 계정 생성: {}", adminEmail);
            return userRepository.save(u);
        });

        if (!props.seedSampleData() || categoryRepository.count() > 0) {
            return;
        }

        User studentA = userRepository.save(new User(
                "student1@academy.local",
                passwordEncoder.encode("student1234!"),
                "김서연",
                UserRole.STUDENT,
                ApprovalStatus.APPROVED
        ));
        User studentB = userRepository.save(new User(
                "student2@academy.local",
                passwordEncoder.encode("student1234!"),
                "박도윤",
                UserRole.STUDENT,
                ApprovalStatus.APPROVED
        ));
        userRepository.save(new User(
                "pending@academy.local",
                passwordEncoder.encode("student1234!"),
                "이승민 (승인대기)",
                UserRole.STUDENT,
                ApprovalStatus.PENDING
        ));

        AssignmentCategory catPlanning = categoryRepository.save(new AssignmentCategory(
                "기획 · 리서치", "planning", "서비스 기획서, 사용자 리서치, IA 설계 과제", 1));
        AssignmentCategory catDesign = categoryRepository.save(new AssignmentCategory(
                "디자인 · 포트폴리오", "design", "UI 시안, 브랜딩, 시각 디자인 결과물", 2));
        AssignmentCategory catDeck = categoryRepository.save(new AssignmentCategory(
                "발표자료 (PPT)", "presentation", "프로젝트 발표 덱 및 피칭 자료", 3));
        AssignmentCategory catReport = categoryRepository.save(new AssignmentCategory(
                "리포트 · 논술", "report", "심층 분석 보고서 및 주간 에세이", 4));

        Assignment a1 = assignmentRepository.save(new Assignment(
                catPlanning,
                instructor,
                "[1주차] 일상 속 불편함을 해결하는 모바일 서비스 기획서",
                "타겟 사용자 정의, 핵심 문제(Pain Point), 해결 방안, 와이어프레임 흐름을 담아 PDF 또는 PPTX로 제출해 주세요.\n\n- 권장 분량: 5~10페이지\n- 참고 이미지나 스케치를 함께 다중 첨부할 수 있습니다.",
                Instant.now().plus(7, ChronoUnit.DAYS)
        ));

        assignmentRepository.save(new Assignment(
                catDesign,
                instructor,
                "[2주차] 미니멀 에디토리얼 스타일 랜딩페이지 시안",
                "타이포그래피 위계와 여백 밸런스에 집중하여 데스크톱/모바일 시안 이미지와 설계 의도 문서를 업로드해 주세요.",
                Instant.now().plus(14, ChronoUnit.DAYS)
        ));

        assignmentRepository.save(new Assignment(
                catDeck,
                instructor,
                "[3주차] 5분 엘리베이터 피치 발표자료 제작",
                "문제-솔루션-차별점-기대효과 4단 구조로 PPTX 또는 PDF 발표자료를 제출해 주세요.",
                Instant.now().plus(21, ChronoUnit.DAYS)
        ));

        assignmentRepository.save(new Assignment(
                catReport,
                instructor,
                "[4주차] 생성형 AI 시대의 UX 변화 트렌드 리포트",
                "국내외 사례 2건 이상을 비교 분석하고 본인의 인사이트를 정리한 DOCX/PDF 리포트를 제출해 주세요.",
                Instant.now().plus(28, ChronoUnit.DAYS)
        ));

        try {
            byte[] pdfA = createSamplePdf("Campus Meal-Pass UX Proposal", "Author: Seoyeon Kim", "1. Problem: Long cafeteria queues at 12:00 PM", "2. Solution: Pre-order & QR Pickup Flow", "3. Expected Impact: -45% waiting time");
            byte[] imgA = createSampleImage("Wireframe Flow A", new Color(37, 99, 235), new Color(239, 246, 255));

            Submission subA = submissionRepository.save(new Submission(
                    a1, studentA, "캠퍼스 식권 사전주문 서비스 기획안",
                    "점심시간 대기열 문제를 해결하기 위한 QR 선결제 흐름과 핵심 화면 와이어프레임을 정리했습니다."
            ));
            subA.setPinned(true);
            subA.setReviewStatus(ReviewStatus.FEEDBACK_DONE);
            subA = submissionRepository.save(subA);

            String keyA1 = "submissions/" + subA.getId() + "/sample_proposal_a.pdf";
            String keyA2 = "submissions/" + subA.getId() + "/sample_wireframe_a.png";
            storageService.putBytes(keyA1, pdfA, "application/pdf");
            storageService.putBytes(keyA2, imgA, "image/png");
            subA.getFiles().add(new SubmissionFile(subA, "캠퍼스_식권_기획서.pdf", keyA1, "application/pdf", pdfA.length, 0));
            subA.getFiles().add(new SubmissionFile(subA, "핵심_와이어프레임.png", keyA2, "image/png", imgA.length, 1));
            subA = submissionRepository.saveAndFlush(subA);
            subA.getFiles().forEach(f -> previewService.processSync(f.getId()));

            feedbackRepository.save(new InstructorFeedback(
                    subA, instructor,
                    "문제 정의가 매우 구체적이고 사용자 여정(주문 -> 픽업)의 병목 지점을 정확히 짚었습니다. 다른 수강생들이 참고할 수 있도록 우수 과제로 고정합니다. 다음 단계에서는 취소/환불 예외 케이스도 함께 보완해 보세요."
            ));
            commentRepository.save(new Comment(subA, studentB, "와이어프레임 구성이 깔끔해서 흐름이 한눈에 들어오네요! QR 픽업 단계 아이디어가 정말 좋습니다."));

            byte[] pdfB = createSamplePdf("Neighborhood Book-Swap App", "Author: Doyun Park", "1. Problem: Unused books piling up at home", "2. Solution: Local 1:1 book exchange map", "3. Next Step: Trust rating & meetup spots");
            Submission subB = submissionRepository.save(new Submission(
                    a1, studentB, "동네 책 교환 플랫폼 초기 기획서",
                    "집에 쌓인 전공서적과 소설을 가까운 이웃과 교환하는 위치 기반 서비스 기획 초안입니다."
            ));
            subB.setReviewStatus(ReviewStatus.NEEDS_REVISION);
            subB = submissionRepository.save(subB);

            String keyB1 = "submissions/" + subB.getId() + "/sample_proposal_b.pdf";
            storageService.putBytes(keyB1, pdfB, "application/pdf");
            subB.getFiles().add(new SubmissionFile(subB, "동네_책교환_기획초안.pdf", keyB1, "application/pdf", pdfB.length, 0));
            subB = submissionRepository.saveAndFlush(subB);
            subB.getFiles().forEach(f -> previewService.processSync(f.getId()));

            feedbackRepository.save(new InstructorFeedback(
                    subB, instructor,
                    "흥미로운 주제입니다! 다만 초기 사용자 확보(Cold Start) 전략과 중고 거래 앱 대비 차별점을 1페이지 더 보완해서 재제출해 주시면 훨씬 설득력이 높아질 것 같습니다."
            ));
            commentRepository.save(new Comment(subB, studentA, "전공서적 교환 수요가 학기 초에 엄청 많을 것 같아요!"));
        } catch (Exception e) {
            log.warn("샘플 제출물 시딩 중 오류 발생: {}", e.getMessage());
        }
    }

    private byte[] createSamplePdf(String title, String subtitle, String... lines) throws Exception {
        try (PDDocument doc = new PDDocument(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            PDPage page = new PDPage(PDRectangle.A4);
            doc.addPage(page);
            try (PDPageContentStream cs = new PDPageContentStream(doc, page)) {
                cs.setNonStrokingColor(new Color(15, 23, 42));
                cs.beginText();
                cs.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD), 22);
                cs.newLineAtOffset(56, 750);
                cs.showText(title);
                cs.endText();

                cs.setNonStrokingColor(new Color(71, 85, 105));
                cs.beginText();
                cs.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA), 12);
                cs.newLineAtOffset(56, 722);
                cs.showText(subtitle);
                cs.endText();

                cs.setStrokingColor(new Color(226, 232, 240));
                cs.moveTo(56, 705);
                cs.lineTo(540, 705);
                cs.stroke();

                cs.setNonStrokingColor(new Color(30, 41, 59));
                int y = 665;
                for (String line : lines) {
                    cs.beginText();
                    cs.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA), 14);
                    cs.newLineAtOffset(56, y);
                    cs.showText(line);
                    cs.endText();
                    y -= 32;
                }
            }
            doc.save(out);
            return out.toByteArray();
        }
    }

    private byte[] createSampleImage(String label, Color accent, Color bg) throws Exception {
        BufferedImage img = new BufferedImage(800, 600, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = img.createGraphics();
        g.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
        g.setColor(bg);
        g.fillRect(0, 0, 800, 600);
        g.setColor(Color.WHITE);
        g.fillRoundRect(60, 60, 680, 480, 24, 24);
        g.setColor(accent);
        g.fillRoundRect(90, 95, 220, 44, 12, 12);
        g.setColor(Color.WHITE);
        g.setFont(new Font("SansSerif", Font.BOLD, 18));
        g.drawString(label, 115, 124);
        g.setColor(new Color(226, 232, 240));
        g.fillRoundRect(90, 170, 290, 320, 16, 16);
        g.fillRoundRect(410, 170, 300, 150, 16, 16);
        g.fillRoundRect(410, 340, 300, 150, 16, 16);
        g.dispose();

        ByteArrayOutputStream out = new ByteArrayOutputStream();
        ImageIO.write(img, "png", out);
        return out.toByteArray();
    }
}