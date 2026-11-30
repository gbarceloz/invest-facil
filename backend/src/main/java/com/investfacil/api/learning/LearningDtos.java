package com.investfacil.api.learning;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class LearningDtos {

    private LearningDtos() {
    }

    public record NextActivity(String type, String title, String reason, String href,
                               String lessonSlug, String exerciseSlug, String key) {
    }

    public record LessonRefView(UUID id, String slug, String title, String moduleTitle,
                                String categoryName, int estimatedMin, String contentType) {
    }

    public record ReviewItem(String key, String conceptKey, String label, String lessonSlug,
                             String lessonTitle, int masteryPercent, String reason,
                             int priority) {
    }

    public record ConceptMasteryView(String conceptKey, String label, int attempts, int correct,
                                     int masteryPercent, String status, Instant lastSeen) {
    }

    public record PracticeRecommendation(UUID exerciseId, String slug, String title, String kind,
                                         String lessonSlug, String lessonTitle, String reason,
                                         String key) {
    }

    public record ModuleProgress(UUID id, String slug, String title, int totalLessons,
                                 int completedLessons, int percent) {
    }

    public record TrackProgress(int totalLessons, int completedLessons, int percent,
                                List<ModuleProgress> modules) {
    }

    public record HistoryItem(String eventType, String label, String lessonSlug,
                              String lessonTitle, Instant occurredAt) {
    }

    public record MasterySummary(int mastered, int learning, int needsReview) {
    }

    public record LearningDashboard(NextActivity nextActivity, LessonRefView nextLesson,
                                    List<ReviewItem> reviews, List<ConceptMasteryView> concepts,
                                    PracticeRecommendation practice, TrackProgress track,
                                    List<HistoryItem> history, MasterySummary mastery) {
    }

    public record SnoozeRequest(@Min(value = 1, message = "Adie por ao menos 1 dia.")
                                @Max(value = 30, message = "Adie por no máximo 30 dias.")
                                int days) {
    }

    public record LearningEventRequest(String eventType, UUID lessonId, UUID exerciseId,
                                       String conceptKey,
                                       @Min(value = 0, message = "Valor inválido.")
                                       @Max(value = 100, message = "Valor inválido.")
                                       Integer value) {
    }
}
