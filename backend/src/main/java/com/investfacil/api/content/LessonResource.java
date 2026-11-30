package com.investfacil.api.content;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "lesson_resources", schema = "investfacil")
@Getter
@Setter
@NoArgsConstructor
public class LessonResource {

    @Id
    private UUID id;

    @Column(name = "lesson_id", nullable = false)
    private UUID lessonId;

    @Column(nullable = false, length = 16)
    private String kind = "REFERENCE";

    @Column(nullable = false, length = 200)
    private String title;

    @Column(length = 160)
    private String institution;

    @Column(nullable = false, length = 500)
    private String url;

    @Column(name = "accessed_at")
    private LocalDate accessedAt;

    @Column(name = "reviewed_at")
    private LocalDate reviewedAt;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(nullable = false, columnDefinition = "jsonb")
    private List<String> concepts = new ArrayList<>();

    @Column(name = "display_order", nullable = false)
    private int displayOrder;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @PrePersist
    void onCreate() {
        if (id == null) {
            id = UUID.randomUUID();
        }
        if (createdAt == null) {
            createdAt = Instant.now();
        }
        if (concepts == null) {
            concepts = new ArrayList<>();
        }
    }
}
