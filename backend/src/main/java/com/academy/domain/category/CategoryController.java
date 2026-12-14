package com.academy.domain.category;

import com.academy.common.ApiException;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/categories")
public class CategoryController {

    private final AssignmentCategoryRepository categoryRepository;

    public CategoryController(AssignmentCategoryRepository categoryRepository) {
        this.categoryRepository = categoryRepository;
    }

    public record CategoryRequest(
            @NotBlank(message = "카테고리 이름을 입력해 주세요.") String name,
            @NotBlank(message = "슬러그(영문/숫자)를 입력해 주세요.") String slug,
            String description,
            Integer displayOrder,
            Boolean active
    ) {}

    public record CategoryResponse(
            Long id,
            String name,
            String slug,
            String description,
            int displayOrder,
            boolean active
    ) {
        public static CategoryResponse from(AssignmentCategory c) {
            return new CategoryResponse(c.getId(), c.getName(), c.getSlug(), c.getDescription(), c.getDisplayOrder(), c.isActive());
        }
    }

    @GetMapping
    public List<CategoryResponse> list(@RequestParam(defaultValue = "false") boolean includeInactive) {
        List<AssignmentCategory> list = includeInactive
                ? categoryRepository.findAllByOrderByDisplayOrderAscIdAsc()
                : categoryRepository.findByActiveTrueOrderByDisplayOrderAscIdAsc();
        return list.stream().map(CategoryResponse::from).toList();
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('INSTRUCTOR', 'ADMIN')")
    @ResponseStatus(HttpStatus.CREATED)
    public CategoryResponse create(@Valid @RequestBody CategoryRequest req) {
        String slug = req.slug().trim().toLowerCase().replaceAll("[^a-z0-9-]", "-");
        if (categoryRepository.existsBySlug(slug)) {
            throw new ApiException(HttpStatus.CONFLICT, "이미 존재하는 슬러그입니다: " + slug);
        }
        AssignmentCategory saved = categoryRepository.save(new AssignmentCategory(
                req.name().trim(),
                slug,
                req.description() != null ? req.description().trim() : "",
                req.displayOrder() != null ? req.displayOrder() : 0
        ));
        return CategoryResponse.from(saved);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('INSTRUCTOR', 'ADMIN')")
    public CategoryResponse update(@PathVariable Long id, @RequestBody CategoryRequest req) {
        AssignmentCategory cat = categoryRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "카테고리를 찾을 수 없습니다."));
        String slug = req.slug() != null ? req.slug().trim().toLowerCase().replaceAll("[^a-z0-9-]", "-") : null;
        if (slug != null && !slug.equals(cat.getSlug()) && categoryRepository.existsBySlug(slug)) {
            throw new ApiException(HttpStatus.CONFLICT, "이미 존재하는 슬러그입니다: " + slug);
        }
        cat.update(req.name(), slug, req.description(), req.displayOrder(), req.active());
        return CategoryResponse.from(categoryRepository.save(cat));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('INSTRUCTOR', 'ADMIN')")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        if (!categoryRepository.existsById(id)) {
            throw new ApiException(HttpStatus.NOT_FOUND, "카테고리를 찾을 수 없습니다.");
        }
        categoryRepository.deleteById(id);
    }
}