package com.investfacil.api.learning;

import com.investfacil.api.content.ContentCatalog;
import com.investfacil.api.content.LessonExercise;
import com.investfacil.api.content.LessonExerciseRepository;
import com.investfacil.api.progress.UserConceptStat;
import com.investfacil.api.progress.UserConceptStatRepository;
import com.investfacil.api.progress.UserProgressRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class LearningDashboardService {

    private final ContentCatalog catalog;
    private final UserProgressRepository progress;
    private final UserConceptStatRepository conceptStats;
    private final LessonExerciseRepository exercises;
    private final PracticeCompletionRepository practice;
    private final LearningEventRepository events;
    private final RecommendationDismissalRepository dismissals;

    public LearningDashboardService(ContentCatalog catalog, UserProgressRepository progress,
                                    UserConceptStatRepository conceptStats,
                                    LessonExerciseRepository exercises,
                                    PracticeCompletionRepository practice,
                                    LearningEventRepository events,
                                    RecommendationDismissalRepository dismissals) {
        this.catalog = catalog;
        this.progress = progress;
        this.conceptStats = conceptStats;
        this.exercises = exercises;
        this.practice = practice;
        this.events = events;
        this.dismissals = dismissals;
    }

    @Transactional(readOnly = true)
    public LearningDtos.LearningDashboard dashboard(UUID userId) {
        List<ContentCatalog.LessonRef> lessons = catalog.publishedLessons();
        Map<UUID, ContentCatalog.LessonRef> lessonById = lessons.stream()
                .collect(Collectors.toMap(ContentCatalog.LessonRef::id, Function.identity()));
        Map<String, ContentCatalog.LessonRef> lessonByConcept = new LinkedHashMap<>();
        for (ContentCatalog.LessonRef lesson : lessons) {
            for (String concept : lesson.concepts()) {
                lessonByConcept.putIfAbsent(concept, lesson);
            }
        }
        Set<UUID> completed = new HashSet<>(progress.lessonIdsByUser(userId));
        Instant now = Instant.now();
        Set<String> snoozed = dismissals
                .findByIdUserIdAndSnoozedUntilAfter(userId, now).stream()
                .map(item -> item.getId().getRecommendationKey())
                .collect(Collectors.toSet());

        List<UserConceptStat> stats = conceptStats
                .findByIdUserIdOrderByLastSeenDesc(userId);
        List<LearningDtos.ReviewItem> reviews = new ArrayList<>();
        for (UserConceptStat stat : stats) {
            String concept = stat.getId().getConceptKey();
            if (stat.getAttempts() == 0 || "MASTERED".equals(stat.status())) continue;
            String key = "review:" + concept;
            if (snoozed.contains(key)) continue;
            ContentCatalog.LessonRef lesson = lessonByConcept.get(concept);
            if (lesson == null) continue;
            int priority = "NEEDS_REVIEW".equals(stat.status()) ? 0 : 1;
            String reason = Boolean.FALSE.equals(stat.getLastCorrect())
                    ? "A última resposta deste conceito foi incorreta."
                    : "O domínio ainda está abaixo de 80%; uma revisão curta ajuda a fixar.";
            reviews.add(new LearningDtos.ReviewItem(key, concept, label(concept, lesson),
                    lesson.slug(), lesson.title(), stat.masteryPercent(), reason, priority));
        }
        reviews.sort(Comparator.comparingInt(LearningDtos.ReviewItem::priority)
                .thenComparingInt(LearningDtos.ReviewItem::masteryPercent));
        reviews = reviews.stream().limit(4).toList();

        List<LearningDtos.ConceptMasteryView> concepts = stats.stream()
                .limit(12)
                .map(stat -> new LearningDtos.ConceptMasteryView(
                        stat.getId().getConceptKey(),
                        label(stat.getId().getConceptKey(),
                                lessonByConcept.get(stat.getId().getConceptKey())),
                        stat.getAttempts(), stat.getCorrect(), stat.masteryPercent(),
                        stat.status(), stat.getLastSeen()))
                .toList();

        ContentCatalog.LessonRef nextLesson = lessons.stream()
                .filter(lesson -> !completed.contains(lesson.id()))
                .findFirst().orElse(null);
        LearningDtos.LessonRefView nextLessonView = nextLesson == null ? null
                : lessonView(nextLesson);

        Set<UUID> completedPractices = practice.findByUserIdOrderByCompletedAtDesc(userId)
                .stream().map(PracticeCompletion::getExerciseId)
                .collect(Collectors.toSet());
        LearningDtos.PracticeRecommendation practiceRecommendation = null;
        List<ContentCatalog.LessonRef> practiceCandidates = new ArrayList<>();
        lessons.stream().filter(lesson -> completed.contains(lesson.id()))
                .forEach(practiceCandidates::add);
        if (nextLesson != null) practiceCandidates.add(nextLesson);
        for (ContentCatalog.LessonRef lesson : practiceCandidates) {
            for (LessonExercise exercise : exercises
                    .findByLessonIdAndPublishedTrueOrderByDisplayOrderAsc(lesson.id())) {
                String key = "practice:" + exercise.getId();
                if (completedPractices.contains(exercise.getId()) || snoozed.contains(key)) {
                    continue;
                }
                practiceRecommendation = new LearningDtos.PracticeRecommendation(
                        exercise.getId(), exercise.getSlug(), exercise.getTitle(),
                        exercise.getKind(), lesson.slug(), lesson.title(),
                        "Aplique o conceito de “" + lesson.title() + "” em uma atividade curta.",
                        key);
                break;
            }
            if (practiceRecommendation != null) break;
        }

        LearningDtos.NextActivity nextActivity = chooseActivity(nextLessonView, reviews,
                practiceRecommendation);

        LearningDtos.TrackProgress track = track(lessons, completed);
        List<LearningDtos.HistoryItem> history = events
                .findTop20ByUserIdOrderByOccurredAtDesc(userId).stream()
                .limit(8)
                .map(event -> {
                    ContentCatalog.LessonRef lesson = event.getLessonId() == null ? null
                            : lessonById.get(event.getLessonId());
                    return new LearningDtos.HistoryItem(event.getEventType(),
                            eventLabel(event.getEventType()),
                            lesson != null ? lesson.slug() : null,
                            lesson != null ? lesson.title() : null,
                            event.getOccurredAt());
                }).toList();
        int mastered = (int) stats.stream()
                .filter(stat -> "MASTERED".equals(stat.status())).count();
        int learning = (int) stats.stream()
                .filter(stat -> "LEARNING".equals(stat.status())).count();
        int needsReview = (int) stats.stream()
                .filter(stat -> "NEEDS_REVIEW".equals(stat.status())).count();
        return new LearningDtos.LearningDashboard(nextActivity, nextLessonView, reviews,
                concepts, practiceRecommendation, track, history,
                new LearningDtos.MasterySummary(mastered, learning, needsReview));
    }

    @Transactional
    public void snooze(UUID userId, String recommendationKey, int days) {
        if (recommendationKey == null || recommendationKey.isBlank()
                || recommendationKey.length() > 120) {
            throw com.investfacil.api.common.error.BusinessException
                    .badRequest("INVALID_RECOMMENDATION", "Recomendação inválida.");
        }
        Instant until = Instant.now().plus(days, ChronoUnit.DAYS);
        RecommendationDismissal dismissal = dismissals
                .findById(new RecommendationDismissalId(userId, recommendationKey))
                .orElseGet(RecommendationDismissal::new);
        dismissal.setId(new RecommendationDismissalId(userId, recommendationKey));
        dismissal.setSnoozedUntil(until);
        dismissals.save(dismissal);
    }

    private LearningDtos.NextActivity chooseActivity(
            LearningDtos.LessonRefView nextLesson,
            List<LearningDtos.ReviewItem> reviews,
            LearningDtos.PracticeRecommendation practice) {
        LearningDtos.ReviewItem urgent = reviews.stream()
                .filter(item -> item.masteryPercent() < 50).findFirst().orElse(null);
        if (urgent != null) {
            return new LearningDtos.NextActivity("REVIEW", urgent.label(),
                    urgent.reason(), "/app/aprender/aula/" + urgent.lessonSlug(),
                    urgent.lessonSlug(), null, urgent.key());
        }
        if (nextLesson != null) {
            return new LearningDtos.NextActivity("LESSON", nextLesson.title(),
                    "Próxima aula da sua trilha, na ordem recomendada.",
                    "/app/aprender/aula/" + nextLesson.slug(), nextLesson.slug(), null,
                    "lesson:" + nextLesson.id());
        }
        if (practice != null) {
            return new LearningDtos.NextActivity("PRACTICE", practice.title(),
                    practice.reason(), hrefFor(practice), practice.lessonSlug(),
                    practice.slug(), practice.key());
        }
        LearningDtos.ReviewItem review = reviews.stream().findFirst().orElse(null);
        if (review != null) {
            return new LearningDtos.NextActivity("REVIEW", review.label(), review.reason(),
                    "/app/aprender/aula/" + review.lessonSlug(), review.lessonSlug(),
                    null, review.key());
        }
        return new LearningDtos.NextActivity("REVIEW", "Revisar a última aula",
                "Você concluiu as aulas disponíveis; uma revisão rápida consolida o aprendizado.",
                "/app/aprender", null, null, "review:all");
    }

    private LearningDtos.TrackProgress track(List<ContentCatalog.LessonRef> lessons,
                                             Set<UUID> completed) {
        Map<UUID, String> moduleTitles = catalog.allModules().stream()
                .collect(Collectors.toMap(ContentCatalog.ModuleRef::id,
                        ContentCatalog.ModuleRef::title));
        Map<UUID, String> moduleSlugs = catalog.allModules().stream()
                .collect(Collectors.toMap(ContentCatalog.ModuleRef::id,
                        ContentCatalog.ModuleRef::slug));
        Map<UUID, List<ContentCatalog.LessonRef>> byModule = lessons.stream()
                .collect(Collectors.groupingBy(ContentCatalog.LessonRef::moduleId));
        List<LearningDtos.ModuleProgress> modules = byModule.entrySet().stream()
                .map(entry -> {
                    int total = entry.getValue().size();
                    int done = (int) entry.getValue().stream()
                            .filter(lesson -> completed.contains(lesson.id())).count();
                    int percent = total == 0 ? 0
                            : (int) Math.round(done * 100.0 / total);
                    return new LearningDtos.ModuleProgress(entry.getKey(),
                            moduleSlugs.get(entry.getKey()),
                            moduleTitles.get(entry.getKey()), total, done, percent);
                })
                .sorted(Comparator.comparing(LearningDtos.ModuleProgress::title,
                        Comparator.nullsLast(String::compareTo)))
                .toList();
        int total = lessons.size();
        int done = (int) lessons.stream().filter(lesson -> completed.contains(lesson.id())).count();
        return new LearningDtos.TrackProgress(total, done,
                total == 0 ? 0 : (int) Math.round(done * 100.0 / total), modules);
    }

    private LearningDtos.LessonRefView lessonView(ContentCatalog.LessonRef lesson) {
        Map<UUID, String> moduleTitles = catalog.allModules().stream()
                .collect(Collectors.toMap(ContentCatalog.ModuleRef::id,
                        ContentCatalog.ModuleRef::title));
        Map<UUID, String> categoryNames = catalog.allCategories().stream()
                .collect(Collectors.toMap(ContentCatalog.CategoryRef::id,
                        ContentCatalog.CategoryRef::name));
        return new LearningDtos.LessonRefView(lesson.id(), lesson.slug(), lesson.title(),
                moduleTitles.get(lesson.moduleId()), categoryNames.get(lesson.categoryId()),
                lesson.estimatedMin(), lesson.contentType().name());
    }

    private static String hrefFor(LearningDtos.PracticeRecommendation practice) {
        String query = "?lesson=" + practice.lessonSlug() + "&exercise=" + practice.slug();
        return switch (practice.kind()) {
            case "BUDGET_LAB" -> "/app/labs/orcamento" + query;
            case "RESERVE_LAB" -> "/app/labs/reserva" + query;
            case "FIXED_INCOME_LAB" -> "/app/renda-fixa" + query;
            case "PAPER_TRADING_LAB" -> "/app/paper" + query;
            default -> "/app/aprender/aula/" + practice.lessonSlug() + "#pratica";
        };
    }

    private static String label(String concept, ContentCatalog.LessonRef lesson) {
        if (lesson != null && concept.equals(lesson.slug())) {
            return lesson.title();
        }
        String[] parts = concept.replace('_', '-').split("-");
        StringBuilder out = new StringBuilder();
        for (String part : parts) {
            if (part.isBlank()) continue;
            if (!out.isEmpty()) out.append(' ');
            out.append(Character.toUpperCase(part.charAt(0))).append(part.substring(1));
        }
        return out.toString();
    }

    private static String eventLabel(String type) {
        return switch (type) {
            case LearningEventService.LESSON_COMPLETED -> "Aula concluída";
            case LearningEventService.QUIZ_SUBMITTED -> "Quiz respondido";
            case LearningEventService.QUIZ_PASSED -> "Quiz aprovado";
            case LearningEventService.LAB_COMPLETED -> "Atividade prática concluída";
            case LearningEventService.LESSON_STARTED -> "Aula iniciada";
            case LearningEventService.VIDEO_STARTED -> "Vídeo iniciado";
            case LearningEventService.ONBOARDING_COMPLETED -> "Onboarding concluído";
            default -> "Atividade de aprendizagem";
        };
    }
}
