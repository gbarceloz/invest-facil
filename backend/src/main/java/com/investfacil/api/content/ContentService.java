package com.investfacil.api.content;

import com.investfacil.api.common.error.BusinessException;
import com.investfacil.api.progress.QuizQuestionRepository;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class ContentService implements ContentCatalog {

    private final CategoryRepository categories;
    private final CourseModuleRepository modules;
    private final LessonRepository lessons;
    private final UnitRepository units;
    private final LessonResourceRepository resources;
    private final LessonExerciseRepository exercises;
    private final QuizQuestionRepository quizQuestions;
    private final ArticleRepository articles;

    public ContentService(CategoryRepository categories, CourseModuleRepository modules,
                          LessonRepository lessons, UnitRepository units,
                          LessonResourceRepository resources, LessonExerciseRepository exercises,
                          QuizQuestionRepository quizQuestions, ArticleRepository articles) {
        this.categories = categories;
        this.modules = modules;
        this.lessons = lessons;
        this.units = units;
        this.resources = resources;
        this.exercises = exercises;
        this.quizQuestions = quizQuestions;
        this.articles = articles;
    }

    @Transactional(readOnly = true)
    @Cacheable(cacheNames = "content", key = "'catalog'")
    public List<ContentDtos.CategoryView> catalog() {
        List<Category> allCategories = categories.findAllByOrderByDisplayOrderAsc();
        List<CourseModule> allModules = modules.findAllByOrderByDisplayOrderAsc();
        Map<UUID, Long> lessonCounts = lessons.findByPublishedTrueOrderByDisplayOrderAsc().stream()
                .collect(Collectors.groupingBy(Lesson::getModuleId, Collectors.counting()));
        Map<UUID, List<CourseModule>> byCategory = allModules.stream()
                .collect(Collectors.groupingBy(CourseModule::getCategoryId));

        return allCategories.stream().map(category -> new ContentDtos.CategoryView(
                category.getId(), category.getSlug(), category.getName(), category.getDescription(),
                category.getDisplayOrder(),
                byCategory.getOrDefault(category.getId(), List.of()).stream()
                        .sorted(Comparator.comparingInt(CourseModule::getDisplayOrder))
                        .map(module -> new ContentDtos.ModuleSummary(
                                module.getId(), module.getSlug(), module.getTitle(),
                                module.getDescription(), module.getDisplayOrder(),
                                lessonCounts.getOrDefault(module.getId(), 0L)))
                        .toList())).toList();
    }

    @Transactional(readOnly = true)
    @Cacheable(cacheNames = "content", key = "'module:' + #slug")
    public ContentDtos.ModuleDetail module(String slug) {
        CourseModule module = modules.findBySlug(slug)
                .orElseThrow(() -> BusinessException.notFound("Módulo não encontrado."));
        Category category = categories.findById(module.getCategoryId()).orElse(null);
        List<Lesson> published = lessons
                .findByModuleIdAndPublishedTrueOrderByDisplayOrderAsc(module.getId());
        List<ContentDtos.LessonSummary> lessonViews = published.stream()
                .map(this::lessonSummary).toList();

        List<Unit> publishedUnits = units
                .findByModuleIdAndPublishedTrueOrderByDisplayOrderAsc(module.getId());
        Map<UUID, List<ContentDtos.LessonSummary>> byUnit = published.stream()
                .filter(lesson -> lesson.getUnitId() != null)
                .collect(Collectors.groupingBy(Lesson::getUnitId,
                        Collectors.mapping(this::lessonSummary, Collectors.toList())));
        List<ContentDtos.UnitView> unitViews = publishedUnits.stream()
                .map(unit -> new ContentDtos.UnitView(unit.getId(), unit.getSlug(),
                        unit.getTitle(), unit.getDescription(), unit.getDisplayOrder(),
                        byUnit.getOrDefault(unit.getId(), List.of()).stream()
                                .sorted(Comparator.comparingInt(ContentDtos.LessonSummary::order))
                                .toList()))
                .toList();

        return new ContentDtos.ModuleDetail(module.getId(), module.getSlug(), module.getTitle(),
                module.getDescription(),
                category != null ? category.getSlug() : null,
                category != null ? category.getName() : null,
                unitViews, lessonViews);
    }

    @Transactional(readOnly = true)
    @Cacheable(cacheNames = "content", key = "'lesson:' + #slug")
    public ContentDtos.LessonDetail lesson(String slug) {
        Lesson lesson = lessons.findBySlugAndPublishedTrue(slug)
                .orElseThrow(() -> BusinessException.notFound("Aula não encontrada."));
        CourseModule module = modules.findById(lesson.getModuleId()).orElse(null);
        Category category = module == null ? null
                : categories.findById(module.getCategoryId()).orElse(null);
        Unit unit = lesson.getUnitId() == null ? null
                : units.findById(lesson.getUnitId()).orElse(null);
        List<ContentDtos.ArticleSummary> related = category == null ? List.of()
                : articleSummaries(articles.findByCategoryIdAndPublishedTrueOrderByPublishedAtDesc(
                category.getId()));
        List<ContentDtos.ResourceView> resourceViews = resources
                .findByLessonIdOrderByDisplayOrderAsc(lesson.getId()).stream()
                .map(resource -> new ContentDtos.ResourceView(resource.getId(), resource.getKind(),
                        resource.getTitle(), resource.getInstitution(), resource.getUrl(),
                        resource.getAccessedAt(), resource.getReviewedAt(),
                        resource.getConcepts()))
                .toList();
        List<ContentDtos.ExerciseView> exerciseViews = exercises
                .findByLessonIdAndPublishedTrueOrderByDisplayOrderAsc(lesson.getId()).stream()
                .map(exercise -> new ContentDtos.ExerciseView(exercise.getId(), exercise.getSlug(),
                        exercise.getTitle(), exercise.getDescription(), exercise.getKind(),
                        exercise.getConfig(), exercise.getPassingScore(), exercise.getDisplayOrder()))
                .toList();
        long quizCount = quizQuestions.countByLessonId(lesson.getId());

        return new ContentDtos.LessonDetail(
                lesson.getId(), lesson.getSlug(), lesson.getTitle(), lesson.getDescription(),
                lesson.getContentMd(),
                lesson.getEstimatedMin() == null ? 3 : lesson.getEstimatedMin(),
                lesson.getDisplayOrder(),
                lesson.getModuleId(),
                module != null ? module.getSlug() : null,
                module != null ? module.getTitle() : null,
                unit != null ? unit.getSlug() : null,
                unit != null ? unit.getTitle() : null,
                category != null ? category.getSlug() : null,
                category != null ? category.getName() : null,
                lesson.getContentType().name(), lesson.getLevel().name(),
                lesson.getObjectives(), lesson.getPrerequisites(), lesson.getConcepts(),
                lesson.getVersion(), lesson.getReviewedAt(), lesson.getThumbnailUrl(),
                lesson.getTranscriptMd(),
                lesson.getContentType() == LessonContentType.VIDEO,
                quizCount > 0, resourceViews, exerciseViews, related);
    }

    @Transactional(readOnly = true)
    @Cacheable(cacheNames = "content", key = "'articles'")
    public List<ContentDtos.ArticleSummary> articleList() {
        return articleSummaries(articles.findByPublishedTrueOrderByPublishedAtDesc());
    }

    @Transactional(readOnly = true)
    @Cacheable(cacheNames = "content", key = "'article:' + #slug")
    public ContentDtos.ArticleDetail article(String slug) {
        Article article = articles.findBySlugAndPublishedTrue(slug)
                .orElseThrow(() -> BusinessException.notFound("Artigo não encontrado."));
        Category category = article.getCategoryId() == null ? null
                : categories.findById(article.getCategoryId()).orElse(null);
        return new ContentDtos.ArticleDetail(article.getId(), article.getSlug(), article.getTitle(),
                article.getSubtitle(), article.getContentMd(), article.getSourceName(),
                article.getSourceUrl(), article.getReadingMinutes(), article.getPublishedAt(),
                category != null ? category.getSlug() : null,
                category != null ? category.getName() : null);
    }

    @Transactional(readOnly = true)
    @Cacheable(cacheNames = "content", key = "'search:' + #query")
    public ContentDtos.SearchResults search(String query) {
        String normalized = query == null ? "" : query.trim();
        if (normalized.length() < 2) {
            return new ContentDtos.SearchResults(List.of(), List.of());
        }
        return new ContentDtos.SearchResults(
                lessons.searchPublished(normalized).stream().map(this::lessonSummary).toList(),
                articleSummaries(articles.searchPublished(normalized)));
    }

    // ------------------------------------------------------------------
    // ContentCatalog
    // ------------------------------------------------------------------

    @Override
    @Transactional(readOnly = true)
    public Optional<LessonRef> findLesson(UUID id) {
        return lessons.findById(id).map(this::toRef);
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<LessonRef> findLessonBySlug(String slug) {
        return lessons.findBySlugAndPublishedTrue(slug).map(this::toRef);
    }

    @Override
    @Transactional(readOnly = true)
    public List<LessonRef> publishedLessons() {
        return lessons.findOrderedPublished().stream().map(this::toRef).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<ModuleRef> allModules() {
        return modules.findAllByOrderByDisplayOrderAsc().stream()
                .map(module -> new ModuleRef(module.getId(), module.getCategoryId(),
                        module.getSlug(), module.getTitle()))
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<CategoryRef> allCategories() {
        return categories.findAllByOrderByDisplayOrderAsc().stream()
                .map(category -> new CategoryRef(category.getId(), category.getSlug(),
                        category.getName()))
                .toList();
    }

    // ------------------------------------------------------------------
    // Mapping
    // ------------------------------------------------------------------

    private LessonRef toRef(Lesson lesson) {
        CourseModule module = modules.findById(lesson.getModuleId()).orElse(null);
        return new LessonRef(lesson.getId(), lesson.getModuleId(),
                module != null ? module.getCategoryId() : null,
                lesson.getSlug(), lesson.getTitle(),
                lesson.getEstimatedMin() == null ? 3 : lesson.getEstimatedMin(),
                lesson.isPublished(), lesson.getContentType(), lesson.getConcepts());
    }

    private ContentDtos.LessonSummary lessonSummary(Lesson lesson) {
        Unit unit = lesson.getUnitId() == null ? null
                : units.findById(lesson.getUnitId()).orElse(null);
        return new ContentDtos.LessonSummary(
                lesson.getId(), lesson.getSlug(), lesson.getTitle(), lesson.getDescription(),
                lesson.getEstimatedMin() == null ? 3 : lesson.getEstimatedMin(),
                lesson.getDisplayOrder(), lesson.getModuleId(),
                unit != null ? unit.getSlug() : null,
                lesson.getContentType().name(), lesson.getLevel().name(),
                lesson.getContentType() == LessonContentType.VIDEO,
                quizQuestions.countByLessonId(lesson.getId()) > 0,
                (int) exercises.countByLessonId(lesson.getId()));
    }

    private List<ContentDtos.ArticleSummary> articleSummaries(List<Article> source) {
        Map<UUID, Category> categoryCache = new HashMap<>();
        List<ContentDtos.ArticleSummary> result = new ArrayList<>();
        for (Article article : source) {
            Category category = null;
            if (article.getCategoryId() != null) {
                category = categoryCache.computeIfAbsent(article.getCategoryId(),
                        id -> categories.findById(id).orElse(null));
            }
            result.add(new ContentDtos.ArticleSummary(article.getId(), article.getSlug(),
                    article.getTitle(), article.getSubtitle(), article.getReadingMinutes(),
                    article.getPublishedAt(),
                    category != null ? category.getSlug() : null,
                    category != null ? category.getName() : null));
        }
        return result;
    }
}
