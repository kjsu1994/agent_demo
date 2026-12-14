package com.academy.common;

import com.academy.domain.assignment.AssignmentRepository;
import com.academy.domain.category.AssignmentCategoryRepository;
import com.academy.domain.submission.SubmissionRepository;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/public")
public class PublicAcademyController {

    private final AssignmentCategoryRepository categoryRepository;
    private final AssignmentRepository assignmentRepository;
    private final SubmissionRepository submissionRepository;

    public PublicAcademyController(
            AssignmentCategoryRepository categoryRepository,
            AssignmentRepository assignmentRepository,
            SubmissionRepository submissionRepository
    ) {
        this.categoryRepository = categoryRepository;
        this.assignmentRepository = assignmentRepository;
        this.submissionRepository = submissionRepository;
    }

    @GetMapping("/overview")
    public Map<String, Object> overview() {
        List<Map<String, Object>> categories = categoryRepository.findByActiveTrueOrderByDisplayOrderAscIdAsc()
                .stream()
                .map(c -> Map.<String, Object>of(
                        "name", c.getName(),
                        "slug", c.getSlug(),
                        "description", c.getDescription() != null ? c.getDescription() : ""
                ))
                .toList();

        return Map.of(
                "academyName", "아틀리에 아카데미",
                "tagline", "출제부터 피드백, 동료 비교까지 — 성장의 기준을 만드는 실전 과제 플랫폼",
                "stats", Map.of(
                        "categoryCount", categories.size(),
                        "assignmentCount", assignmentRepository.count(),
                        "submissionCount", submissionRepository.count()
                ),
                "categories", categories
        );
    }
}