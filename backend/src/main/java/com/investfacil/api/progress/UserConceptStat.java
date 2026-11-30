package com.investfacil.api.progress;

import jakarta.persistence.Column;
import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

@Entity
@Table(name = "user_concept_stats", schema = "investfacil")
@Getter
@Setter
@NoArgsConstructor
public class UserConceptStat {

    @EmbeddedId
    private UserConceptStatId id;

    @Column(nullable = false)
    private int attempts;

    @Column(nullable = false)
    private int correct;

    @Column(name = "last_correct")
    private Boolean lastCorrect;

    @Column(name = "last_seen", nullable = false)
    private Instant lastSeen;

    public int masteryPercent() {
        if (attempts <= 0) return 0;
        double accuracy = correct * 100.0 / attempts;
        double confidence = 0.6 + 0.4 * Math.min(1.0, attempts / 3.0);
        int score = (int) Math.round(accuracy * confidence);
        if (Boolean.FALSE.equals(lastCorrect)) {
            score = Math.min(score, 60);
        }
        return Math.max(0, Math.min(100, score));
    }

    public String status() {
        int mastery = masteryPercent();
        if (attempts >= 3 && mastery >= 80) return "MASTERED";
        if (attempts == 0) return "NOT_STARTED";
        if (mastery >= 50) return "LEARNING";
        return "NEEDS_REVIEW";
    }
}
