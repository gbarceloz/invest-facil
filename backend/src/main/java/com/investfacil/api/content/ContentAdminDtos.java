package com.investfacil.api.content;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class ContentAdminDtos {

    private ContentAdminDtos() {
    }

    public record AdminLessonView(UUID id, String slug, String title, String moduleSlug,
                                  String moduleTitle, String unitSlug, String contentType,
                                  String level, String contentStatus, int version,
                                  int estimatedMin, Instant updatedAt, Instant reviewedAt,
                                  Instant publishedAt, boolean hasVideo, boolean hasQuiz,
                                  int resourceCount, int exerciseCount,
                                  List<String> validationIssues) {
    }

    public record UpdateLessonRequest(
            @Size(max = 150, message = "Título muito longo.") String title,
            @Size(max = 500, message = "Descrição muito longa.") String description,
            String contentMd,
            @Size(max = 20, message = "Máximo de 20 objetivos.") List<String> objectives,
            @Size(max = 20, message = "Máximo de 20 conceitos.") List<String> concepts,
            @Size(max = 20, message = "Máximo de 20 pré-requisitos.") List<String> prerequisites,
            String level,
            String contentType,
            @Min(value = 1, message = "Duração mínima de 1 minuto.")
            @Max(value = 120, message = "Duração máxima de 120 minutos.") Integer estimatedMin,
            String contentStatus,
            Boolean reviewed
    ) {
    }

    public record AdminAnalyticsView(
            int totalStudents,
            int activeStudents7d,
            long onboardingStarted,
            long onboardingCompleted,
            long firstLessonStarted,
            long firstLessonCompleted,
            long lessonsCompleted,
            long quizzesSubmitted,
            long labsCompleted,
            long events7d,
            List<FunnelStep> funnel,
            List<EventCount> topEvents
    ) {
    }

    public record FunnelStep(String key, String label, long count, int percent) {
    }

    public record EventCount(String eventType, long count) {
    }
}
