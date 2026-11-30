package com.investfacil.api.content;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "lessons", schema = "investfacil")
@Getter
@Setter
@NoArgsConstructor
public class Lesson {

    @Id
    private UUID id;

    @Column(name = "module_id", nullable = false)
    private UUID moduleId;

    @Column(name = "unit_id")
    private UUID unitId;

    @Column(nullable = false, length = 80)
    private String slug;

    @Column(nullable = false, length = 150)
    private String title;

    @Column(length = 500)
    private String description;

    @Column(name = "content_md", columnDefinition = "text")
    private String contentMd;

    @Column(name = "transcript_md", columnDefinition = "text")
    private String transcriptMd;

    @Column(name = "estimated_min")
    private Integer estimatedMin;

    @Column(name = "display_order", nullable = false)
    private int displayOrder;

    @Enumerated(EnumType.STRING)
    @Column(name = "content_type", nullable = false, length = 16)
    private LessonContentType contentType = LessonContentType.VIDEO;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private LessonLevel level = LessonLevel.BEGINNER;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(nullable = false, columnDefinition = "jsonb")
    private List<String> objectives = new ArrayList<>();

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(nullable = false, columnDefinition = "jsonb")
    private List<String> prerequisites = new ArrayList<>();

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(nullable = false, columnDefinition = "jsonb")
    private List<String> concepts = new ArrayList<>();

    @Enumerated(EnumType.STRING)
    @Column(name = "content_status", nullable = false, length = 16)
    private ContentStatus contentStatus = ContentStatus.PUBLISHED;

    @Column(nullable = false)
    private int version = 1;

    @Column(name = "thumbnail_url", length = 500)
    private String thumbnailUrl;

    @Column(nullable = false)
    private boolean published;

    @Column(name = "published_at")
    private Instant publishedAt;

    @Column(name = "reviewed_at")
    private Instant reviewedAt;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    void onCreate() {
        if (id == null) {
            id = UUID.randomUUID();
        }
        Instant now = Instant.now();
        createdAt = now;
        updatedAt = now;
        if (contentType == null) contentType = LessonContentType.VIDEO;
        if (level == null) level = LessonLevel.BEGINNER;
        if (contentStatus == null) contentStatus = ContentStatus.PUBLISHED;
        if (objectives == null) objectives = new ArrayList<>();
        if (prerequisites == null) prerequisites = new ArrayList<>();
        if (concepts == null) concepts = new ArrayList<>();
    }

    @PreUpdate
    void onUpdate() {
        updatedAt = Instant.now();
    }
}
