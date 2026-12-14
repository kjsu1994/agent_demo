package com.academy.domain.category;

import jakarta.persistence.*;

@Entity
@Table(name = "assignment_categories")
public class AssignmentCategory {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 80)
    private String name;

    @Column(nullable = false, unique = true, length = 80)
    private String slug;

    @Column(length = 400)
    private String description;

    @Column(nullable = false)
    private int displayOrder = 0;

    @Column(nullable = false)
    private boolean active = true;

    protected AssignmentCategory() {}

    public AssignmentCategory(String name, String slug, String description, int displayOrder) {
        this.name = name;
        this.slug = slug;
        this.description = description;
        this.displayOrder = displayOrder;
    }

    public Long getId() { return id; }
    public String getName() { return name; }
    public String getSlug() { return slug; }
    public String getDescription() { return description; }
    public int getDisplayOrder() { return displayOrder; }
    public boolean isActive() { return active; }

    public void update(String name, String slug, String description, Integer displayOrder, Boolean active) {
        if (name != null && !name.isBlank()) this.name = name.trim();
        if (slug != null && !slug.isBlank()) this.slug = slug.trim().toLowerCase();
        if (description != null) this.description = description.trim();
        if (displayOrder != null) this.displayOrder = displayOrder;
        if (active != null) this.active = active;
    }
}