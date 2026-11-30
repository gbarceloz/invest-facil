package com.investfacil.api.seed;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.investfacil.api.content.Article;
import com.investfacil.api.content.ArticleRepository;
import com.investfacil.api.content.Category;
import com.investfacil.api.content.CategoryRepository;
import com.investfacil.api.content.ContentStatus;
import com.investfacil.api.content.CourseModule;
import com.investfacil.api.content.CourseModuleRepository;
import com.investfacil.api.content.Lesson;
import com.investfacil.api.content.LessonContentType;
import com.investfacil.api.content.LessonExercise;
import com.investfacil.api.content.LessonExerciseRepository;
import com.investfacil.api.content.LessonLevel;
import com.investfacil.api.content.LessonRepository;
import com.investfacil.api.content.LessonResource;
import com.investfacil.api.content.LessonResourceRepository;
import com.investfacil.api.content.Unit;
import com.investfacil.api.content.UnitRepository;
import com.investfacil.api.gamification.Achievement;
import com.investfacil.api.gamification.AchievementRepository;
import com.investfacil.api.progress.QuizOption;
import com.investfacil.api.progress.QuizQuestion;
import com.investfacil.api.progress.QuizQuestionRepository;
import org.springframework.core.io.ClassPathResource;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.InputStream;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** Carrega conteúdo educativo e conquistas uma única vez (idempotente). */
@Service
public class ContentSeedService {

    public record SeedData(List<SeedCategory> categories, List<SeedArticle> articles) {
    }

    public record SeedCategory(String slug, String name, String description, int order,
                               List<SeedModule> modules) {
    }

    public record SeedModule(String slug, String title, String description, int order,
                             List<SeedUnit> units, List<SeedLesson> lessons) {
    }

    public record SeedModuleFile(String categorySlug, String categoryName,
                                 String categoryDescription, int categoryOrder,
                                 SeedModule module) {
    }

    public record SeedUnit(String slug, String title, String description, int order,
                           Boolean published) {
    }

    public record SeedLesson(String slug, String title, String description, int estimatedMin,
                             int order, String unit, String level, String contentType,
                             List<String> objectives, List<String> concepts,
                             List<String> prerequisites, String status, Integer version,
                             String reviewedAt, List<SeedResource> resources,
                             List<SeedExercise> exercises, String content,
                             List<SeedQuestion> quiz) {
    }

    public record SeedResource(String kind, String title, String institution, String url,
                               String accessedAt, String reviewedAt, List<String> concepts) {
    }

    public record SeedExercise(String slug, String title, String description, String kind,
                               Map<String, Object> config, Integer passingScore, int order) {
    }

    public record SeedQuestion(String question, List<String> options, int correctIndex,
                               List<String> optionExplanations, String explanation,
                               String difficulty, String conceptKey) {
    }

    public record SeedArticle(String slug, String title, String subtitle, String categorySlug,
                              int readingMinutes, String content, String sourceName,
                              String sourceUrl) {
    }

    private final CategoryRepository categories;
    private final CourseModuleRepository modules;
    private final LessonRepository lessons;
    private final UnitRepository units;
    private final LessonResourceRepository resources;
    private final LessonExerciseRepository exercises;
    private final ArticleRepository articles;
    private final QuizQuestionRepository questions;
    private final AchievementRepository achievements;
    private final ObjectMapper objectMapper;

    public ContentSeedService(CategoryRepository categories, CourseModuleRepository modules,
                              LessonRepository lessons, UnitRepository units,
                              LessonResourceRepository resources,
                              LessonExerciseRepository exercises, ArticleRepository articles,
                              QuizQuestionRepository questions, AchievementRepository achievements,
                              ObjectMapper objectMapper) {
        this.categories = categories;
        this.modules = modules;
        this.lessons = lessons;
        this.units = units;
        this.resources = resources;
        this.exercises = exercises;
        this.articles = articles;
        this.questions = questions;
        this.achievements = achievements;
        this.objectMapper = objectMapper;
    }

    @Transactional
    @CacheEvict(cacheNames = "content", allEntries = true)
    public void seed() {
        seedAchievements();
        SeedData data;
        try (InputStream input = new ClassPathResource("seed/content.json").getInputStream()) {
            data = objectMapper.readValue(input, SeedData.class);
        } catch (Exception ex) {
            throw new IllegalStateException("Falha ao carregar seed/content.json", ex);
        }
        data = withExtraModules(data);

        // Sincroniza por slug: preserva IDs, progresso e quizzes já existentes,
        // cria apenas o que falta e atualiza textos/ordenação. Nunca apaga conteúdo.
        Map<String, Category> categoryBySlug = new HashMap<>();
        for (SeedCategory seedCategory : data.categories()) {
            Category category = categories.findBySlug(seedCategory.slug()).orElseGet(Category::new);
            category.setSlug(seedCategory.slug());
            category.setName(seedCategory.name());
            category.setDescription(seedCategory.description());
            category.setDisplayOrder(seedCategory.order());
            categories.save(category);
            categoryBySlug.put(category.getSlug(), category);

            for (SeedModule seedModule : seedCategory.modules()) {
                CourseModule module = modules.findBySlug(seedModule.slug()).orElseGet(CourseModule::new);
                module.setCategoryId(category.getId());
                module.setSlug(seedModule.slug());
                module.setTitle(seedModule.title());
                module.setDescription(seedModule.description());
                module.setDisplayOrder(seedModule.order());
                modules.save(module);

                Map<String, Unit> unitBySlug = new HashMap<>();
                if (seedModule.units() != null) {
                    for (SeedUnit seedUnit : seedModule.units()) {
                        Unit unit = units.findByModuleIdAndSlug(module.getId(), seedUnit.slug())
                                .orElseGet(Unit::new);
                        unit.setModuleId(module.getId());
                        unit.setSlug(seedUnit.slug());
                        unit.setTitle(seedUnit.title());
                        unit.setDescription(seedUnit.description());
                        unit.setDisplayOrder(seedUnit.order());
                        unit.setPublished(seedUnit.published() == null || seedUnit.published());
                        units.save(unit);
                        unitBySlug.put(unit.getSlug(), unit);
                    }
                }

                for (SeedLesson seedLesson : seedModule.lessons()) {
                    Lesson lesson = lessons.findBySlug(seedLesson.slug()).orElseGet(Lesson::new);
                    boolean isNew = lesson.getId() == null;
                    lesson.setModuleId(module.getId());
                    lesson.setUnitId(seedLesson.unit() == null ? null
                            : unitBySlug.getOrDefault(seedLesson.unit(), null) == null ? null
                            : unitBySlug.get(seedLesson.unit()).getId());
                    lesson.setSlug(seedLesson.slug());
                    lesson.setTitle(seedLesson.title());
                    if (seedLesson.description() != null) {
                        lesson.setDescription(seedLesson.description());
                    }
                    lesson.setContentMd(seedLesson.content());
                    lesson.setEstimatedMin(seedLesson.estimatedMin());
                    lesson.setDisplayOrder(seedLesson.order());
                    lesson.setContentType(parseEnum(LessonContentType.class,
                            seedLesson.contentType(), LessonContentType.VIDEO));
                    lesson.setLevel(parseEnum(LessonLevel.class,
                            seedLesson.level(), LessonLevel.BEGINNER));
                    lesson.setObjectives(listOrEmpty(seedLesson.objectives()));
                    lesson.setConcepts(listOrEmpty(seedLesson.concepts()).isEmpty()
                            ? List.of(seedLesson.slug()) : seedLesson.concepts());
                    lesson.setPrerequisites(listOrEmpty(seedLesson.prerequisites()));
                    ContentStatus status = parseEnum(ContentStatus.class,
                            seedLesson.status(), ContentStatus.PUBLISHED);
                    lesson.setContentStatus(status);
                    lesson.setPublished(status == ContentStatus.PUBLISHED);
                    lesson.setVersion(seedLesson.version() == null || seedLesson.version() < 1
                            ? 1 : seedLesson.version());
                    if (seedLesson.reviewedAt() != null) {
                        lesson.setReviewedAt(Instant.parse(seedLesson.reviewedAt()));
                    } else if (lesson.getReviewedAt() == null
                            && status == ContentStatus.PUBLISHED) {
                        lesson.setReviewedAt(Instant.now());
                    }
                    lessons.save(lesson);

                    seedResources(lesson, seedLesson.resources());
                    seedExercises(lesson, seedLesson.exercises());

                    if (isNew && seedLesson.quiz() != null) {
                        int position = 1;
                        for (SeedQuestion seedQuestion : seedLesson.quiz()) {
                            QuizQuestion question = new QuizQuestion();
                            question.setLessonId(lesson.getId());
                            question.setPosition(position++);
                            question.setQuestion(seedQuestion.question());
                            List<String> explanations = seedQuestion.optionExplanations();
                            List<QuizOption> options = new ArrayList<>();
                            for (int i = 0; i < seedQuestion.options().size(); i++) {
                                String explanation = explanations != null && i < explanations.size()
                                        ? explanations.get(i) : null;
                                options.add(new QuizOption(seedQuestion.options().get(i), explanation));
                            }
                            question.setOptions(options);
                            question.setCorrectIndex(seedQuestion.correctIndex());
                            question.setExplanation(seedQuestion.explanation());
                            question.setDifficulty(seedQuestion.difficulty() == null
                                    ? "MEDIUM" : seedQuestion.difficulty());
                            question.setConceptKey(seedQuestion.conceptKey());
                            questions.save(question);
                        }
                    }
                }
            }
        }

        Instant now = Instant.now();
        for (SeedArticle seedArticle : data.articles()) {
            Article article = articles.findBySlug(seedArticle.slug()).orElseGet(Article::new);
            boolean isNew = article.getId() == null;
            Category category = categoryBySlug.get(seedArticle.categorySlug());
            article.setCategoryId(category != null ? category.getId() : null);
            article.setSlug(seedArticle.slug());
            article.setTitle(seedArticle.title());
            article.setSubtitle(seedArticle.subtitle());
            article.setContentMd(seedArticle.content());
            article.setSourceName(seedArticle.sourceName());
            article.setSourceUrl(seedArticle.sourceUrl());
            article.setPublished(true);
            if (isNew) {
                article.setPublishedAt(now);
            }
            article.setReadingMinutes(seedArticle.readingMinutes());
            articles.save(article);
        }
    }

    private SeedData withExtraModules(SeedData base) {
        ClassPathResource extra = new ClassPathResource("seed/module02.json");
        if (!extra.exists()) {
            return base;
        }
        try (InputStream input = extra.getInputStream()) {
            SeedModuleFile file = objectMapper.readValue(input, SeedModuleFile.class);
            List<SeedCategory> categories = new ArrayList<>(base.categories());
            categories.add(new SeedCategory(file.categorySlug(), file.categoryName(),
                    file.categoryDescription(), file.categoryOrder(),
                    List.of(file.module())));
            return new SeedData(categories, base.articles());
        } catch (Exception ex) {
            throw new IllegalStateException("Falha ao carregar seed/module02.json", ex);
        }
    }

    private void seedResources(Lesson lesson, List<SeedResource> seeds) {        if (seeds == null) return;
        int order = 1;
        for (SeedResource seed : seeds) {
            LessonResource resource = resources.findByLessonIdAndTitle(lesson.getId(), seed.title())
                    .orElseGet(LessonResource::new);
            resource.setLessonId(lesson.getId());
            resource.setKind(seed.kind() == null ? "REFERENCE" : seed.kind());
            resource.setTitle(seed.title());
            resource.setInstitution(seed.institution());
            resource.setUrl(seed.url());
            resource.setAccessedAt(parseDate(seed.accessedAt()));
            resource.setReviewedAt(parseDate(seed.reviewedAt()));
            resource.setConcepts(listOrEmpty(seed.concepts()));
            resource.setDisplayOrder(order++);
            resources.save(resource);
        }
    }

    private void seedExercises(Lesson lesson, List<SeedExercise> seeds) {
        if (seeds == null) return;
        int fallbackOrder = 1;
        for (SeedExercise seed : seeds) {
            LessonExercise exercise = exercises.findByLessonIdAndSlug(lesson.getId(), seed.slug())
                    .orElseGet(LessonExercise::new);
            exercise.setLessonId(lesson.getId());
            exercise.setSlug(seed.slug());
            exercise.setTitle(seed.title());
            exercise.setDescription(seed.description());
            exercise.setKind(seed.kind());
            exercise.setConfig(seed.config() == null ? new LinkedHashMap<>() : seed.config());
            exercise.setPassingScore(seed.passingScore() == null ? 1 : seed.passingScore());
            exercise.setDisplayOrder(seed.order() == 0 ? fallbackOrder : seed.order());
            exercise.setPublished(true);
            exercises.save(exercise);
            fallbackOrder++;
        }
    }

    private static List<String> listOrEmpty(List<String> value) {
        return value == null ? List.of() : value;
    }

    private static LocalDate parseDate(String value) {
        return value == null || value.isBlank() ? null : LocalDate.parse(value);
    }

    private static <E extends Enum<E>> E parseEnum(Class<E> type, String value, E fallback) {
        if (value == null || value.isBlank()) return fallback;
        try {
            return Enum.valueOf(type, value.trim().toUpperCase());
        } catch (IllegalArgumentException ex) {
            return fallback;
        }
    }

    private void seedAchievements() {
        createAchievement("FIRST_LESSON", "Primeira missão",
                "Conclua sua primeira aula.", 20);
        createAchievement("FIRST_QUIZ", "Primeiro quiz",
                "Responda ao seu primeiro quiz.", 20);
        createAchievement("STREAK_7", "7 dias estudando",
                "Mantenha uma sequência de 7 dias de estudo.", 50);
        createAchievement("QUIZ_MASTER", "Mestre dos quizzes",
                "Alcance média de 80% com pelo menos 3 quizzes.", 80);
        createAchievement("MODULE_FINISHED", "Trilha concluída",
                "Conclua todas as aulas de um módulo.", 100);
        createAchievement("XP_1000", "Mil de XP",
                "Acumule 1.000 XP de aprendizado.", 0);
        createAchievement("FIRST_SIMULATION", "Primeira simulação",
                "Salve sua primeira simulação financeira.", 30);
    }

    private void createAchievement(String code, String name, String description, int xpReward) {
        if (achievements.findByCode(code).isPresent()) {
            return;
        }
        Achievement achievement = new Achievement();
        achievement.setCode(code);
        achievement.setName(name);
        achievement.setDescription(description);
        achievement.setXpReward(xpReward);
        achievements.save(achievement);
    }
}
