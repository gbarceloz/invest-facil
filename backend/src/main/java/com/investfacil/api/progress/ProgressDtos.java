package com.investfacil.api.progress;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class ProgressDtos {

    private ProgressDtos() {
    }

    public record CompleteLessonResponse(boolean alreadyCompleted, int xpAwarded, int totalXp,
                                         String level, int currentStreak) {
    }

    public record LessonStatus(boolean completed, int bestQuizPercent, int attempts,
                               boolean videoWatched, boolean quizPassed, boolean canStartQuiz,
                               int fichas, int fichasMax, int passPercent,
                               int videoPositionSeconds, Integer videoDurationSeconds,
                               String contentType, boolean requiresVideo, boolean hasQuiz,
                               List<UUID> completedExerciseIds) {
    }

    public record CategoryProgress(UUID id, String slug, String name, int totalLessons,
                                   int completedLessons, int percent) {
    }

    public record RecentActivity(UUID lessonId, String lessonSlug, String lessonTitle,
                                 Instant completedAt) {
    }

    public record NextLesson(UUID id, String slug, String title, String moduleTitle,
                             String categoryName, int estimatedMin) {
    }

    public record ProgressSummary(int totalLessons, int completedLessons, int percent,
                                  int quizAverage, int quizAttempts, int currentStreak,
                                  int bestStreak, int xp, String level,
                                  NextLesson nextLesson,
                                  List<UUID> completedLessonIds,
                                  List<CategoryProgress> categories,
                                  List<RecentActivity> recent) {
    }

    public record VideoProgressRequest(
            boolean watched,
            @Min(value = 0, message = "Posição inválida.")
            int positionSeconds,
            @Min(value = 0, message = "Duração inválida.")
            Integer durationSeconds
    ) {
    }

    public record VideoProgressResponse(UUID lessonId, boolean watched, int positionSeconds,
                                        Integer durationSeconds, Instant watchedAt,
                                        int fichas, int fichasMax, int passPercent) {
    }

    public record QuizQuestionView(UUID id, int position, String question, List<String> options) {
    }

    public record QuizView(UUID lessonId, String lessonTitle, int questionCount,
                           List<QuizQuestionView> questions) {
    }

    public record QuizAnswerRequest(@NotNull(message = "Questão obrigatória.")
                                    UUID questionId,
                                    @Min(value = 0, message = "Alternativa inválida.")
                                    int selectedIndex) {
    }

    public record QuizSubmitRequest(@NotEmpty(message = "Responda ao quiz.")
                                    @Valid List<QuizAnswerRequest> answers) {
    }

    public record QuestionResult(UUID questionId, boolean correct, int selectedIndex,
                                 int correctIndex, String explanation,
                                 String selectedOptionExplanation,
                                 String correctOptionExplanation, String conceptKey) {
    }

    public record QuizResult(int score, int maxScore, int percent, boolean passed,
                             int xpAwarded, int totalXp, String level,
                             List<QuestionResult> results,
                             int fichas, int fichasMax, boolean lessonCompleted,
                             boolean idempotentReplay, boolean videoWatched) {
    }

    public record PracticeCompleteRequest(String result,
                                          @jakarta.validation.constraints.Size(max = 1000,
                                                  message = "Reflexão muito longa.")
                                          String reflection) {
    }

    public record PracticeCompleteResponse(boolean alreadyCompleted, int xpAwarded,
                                           int totalXp, String result) {
    }
}
