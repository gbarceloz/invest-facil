package com.investfacil.api.content;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;

public final class ContentDtos {

    private ContentDtos() {
    }

    public record ModuleSummary(UUID id, String slug, String title, String description,
                                int order, long lessonCount) {
    }

    public record CategoryView(UUID id, String slug, String name, String description,
                               int order, List<ModuleSummary> modules) {
    }

    public record LessonSummary(UUID id, String slug, String title, String description,
                                int estimatedMin, int order, UUID moduleId,
                                String unitSlug, String contentType, String level,
                                boolean hasVideo, boolean hasQuiz, int exerciseCount) {
    }

    public record UnitView(UUID id, String slug, String title, String description,
                           int order, List<LessonSummary> lessons) {
    }

    public record ModuleDetail(UUID id, String slug, String title, String description,
                               String categorySlug, String categoryName,
                               List<UnitView> units, List<LessonSummary> lessons) {
    }

    public record ArticleSummary(UUID id, String slug, String title, String subtitle,
                                 Integer readingMinutes, Instant publishedAt,
                                 String categorySlug, String categoryName) {
    }

    public record ArticleDetail(UUID id, String slug, String title, String subtitle,
                                String contentMd, String sourceName, String sourceUrl,
                                Integer readingMinutes, Instant publishedAt,
                                String categorySlug, String categoryName) {
    }

    public record ResourceView(UUID id, String kind, String title, String institution,
                               String url, LocalDate accessedAt, LocalDate reviewedAt,
                               List<String> concepts) {
    }

    public record ExerciseView(UUID id, String slug, String title, String description,
                               String kind, Map<String, Object> config, int passingScore,
                               int order) {
    }

    public record LessonDetail(UUID id, String slug, String title, String description,
                               String contentMd, int estimatedMin, int order, UUID moduleId,
                               String moduleSlug, String moduleTitle, String unitSlug,
                               String unitTitle, String categorySlug, String categoryName,
                               String contentType, String level, List<String> objectives,
                               List<String> prerequisites, List<String> concepts,
                               int version, Instant reviewedAt, String thumbnailUrl,
                               String transcriptMd, boolean hasVideo, boolean hasQuiz,
                               List<ResourceView> resources, List<ExerciseView> exercises,
                               List<ArticleSummary> relatedArticles) {
    }

    public record SearchResults(List<LessonSummary> lessons, List<ArticleSummary> articles) {
    }
}
