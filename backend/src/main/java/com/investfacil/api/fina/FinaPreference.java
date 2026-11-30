package com.investfacil.api.fina;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "fina_preferences", schema = "investfacil")
@Getter
@Setter
@NoArgsConstructor
public class FinaPreference {

    @Id
    @Column(name = "user_id")
    private UUID userId;

    @Column(name = "proactive_insights", nullable = false)
    private boolean proactiveInsights = true;

    @Column(name = "push_enabled", nullable = false)
    private boolean pushEnabled = true;

    @Column(nullable = false, length = 12)
    private String frequency = "WEEKLY";

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();
}
