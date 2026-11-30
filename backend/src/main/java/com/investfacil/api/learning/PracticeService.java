package com.investfacil.api.learning;

import com.investfacil.api.common.error.BusinessException;
import com.investfacil.api.content.ContentCatalog;
import com.investfacil.api.content.LessonExercise;
import com.investfacil.api.content.LessonExerciseRepository;
import com.investfacil.api.gamification.GamificationDtos;
import com.investfacil.api.gamification.GamificationService;
import com.investfacil.api.progress.ProgressDtos;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;
import java.util.UUID;

@Service
public class PracticeService {

    private static final int PRACTICE_XP = 20;

    private final ContentCatalog catalog;
    private final LessonExerciseRepository exercises;
    private final PracticeCompletionRepository completions;
    private final LearningEventService events;
    private final GamificationService gamification;

    public PracticeService(ContentCatalog catalog, LessonExerciseRepository exercises,
                           PracticeCompletionRepository completions,
                           LearningEventService events, GamificationService gamification) {
        this.catalog = catalog;
        this.exercises = exercises;
        this.completions = completions;
        this.events = events;
        this.gamification = gamification;
    }

    @Transactional
    public ProgressDtos.PracticeCompleteResponse complete(UUID userId, UUID lessonId,
                                                          String exerciseSlug,
                                                          ProgressDtos.PracticeCompleteRequest request) {
        ContentCatalog.LessonRef lesson = catalog.findLesson(lessonId)
                .filter(ContentCatalog.LessonRef::published)
                .orElseThrow(() -> BusinessException.notFound("Aula não encontrada."));
        LessonExercise exercise = exercises.findByLessonIdAndSlug(lessonId, exerciseSlug)
                .filter(LessonExercise::isPublished)
                .orElseThrow(() -> BusinessException.notFound("Atividade não encontrada."));
        String result = request.result() == null ? "COMPLETED"
                : request.result().trim().toUpperCase(Locale.ROOT);
        if (!"COMPLETED".equals(result) && !"NEEDS_REVIEW".equals(result)) {
            throw BusinessException.badRequest("INVALID_PRACTICE_RESULT",
                    "Resultado da atividade inválido.");
        }
        boolean already = completions.existsByUserIdAndExerciseId(userId, exercise.getId());
        if (already) {
            return new ProgressDtos.PracticeCompleteResponse(true, 0,
                    gamification.summary(userId).xp(), "COMPLETED");
        }
        events.record(userId, LearningEventService.LAB_COMPLETED, lessonId, exercise.getId(),
                lesson.concepts().isEmpty() ? lesson.slug() : lesson.concepts().get(0),
                "COMPLETED".equals(result) ? 100 : 0,
                "lab-completed:" + exercise.getId());
        if (!"COMPLETED".equals(result)) {
            return new ProgressDtos.PracticeCompleteResponse(false, 0,
                    gamification.summary(userId).xp(), result);
        }
        PracticeCompletion completion = new PracticeCompletion();
        completion.setUserId(userId);
        completion.setLessonId(lessonId);
        completion.setExerciseId(exercise.getId());
        completion.setResult(result);
        completions.save(completion);
        gamification.awardXp(userId, PRACTICE_XP, "PRACTICE:" + exercise.getSlug(), lessonId);
        GamificationDtos.GamificationSummary summary = gamification.summary(userId);
        return new ProgressDtos.PracticeCompleteResponse(false, PRACTICE_XP, summary.xp(), result);
    }
}
