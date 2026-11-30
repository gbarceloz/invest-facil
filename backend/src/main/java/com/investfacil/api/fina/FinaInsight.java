package com.investfacil.api.fina;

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
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

@Entity
@Table(name = "fina_insights", schema = "investfacil")
@Getter
@Setter
@NoArgsConstructor
public class FinaInsight {

    @Id
    private UUID id;

    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Column(nullable = false, length = 48)
    private String kind;

    @Column(nullable = false, length = 16)
    private String severity = "INFO";

    @Column(nullable = false, length = 160)
    private String title;

    @Column(nullable = false, length = 800)
    private String body;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(nullable = false, columnDefinition = "jsonb")
    private Map<String, Object> evidence = new LinkedHashMap<>();

    @Column(name = "dedupe_key", nullable = false, length = 160)
    private String dedupeKey;

    @Column(name = "period_start")
    private LocalDate periodStart;

    @Column(name = "period_end")
    private LocalDate periodEnd;

    @Column(nullable = false, length = 12)
    private String status = "NEW";

    @Column(name = "generated_at", nullable = false)
    private Instant generatedAt;

    @Column(name = "read_at")
    private Instant readAt;

    @Column(name = "pushed_at")
    private Instant pushedAt;

    @PrePersist
    void onCreate() {
        if (id == null) id = UUID.randomUUID();
        if (generatedAt == null) generatedAt = Instant.now();
        if (evidence == null) evidence = new LinkedHashMap<>();
    }
}
