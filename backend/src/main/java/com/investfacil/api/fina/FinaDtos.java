package com.investfacil.api.fina;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;

public final class FinaDtos {

    private FinaDtos() {
    }

    public record ProfileView(
            boolean hasProfile,
            String name,
            String declaredGoal,
            String financialSituation,
            String knowledgeLevel,
            String emergencyReserve,
            String highInterestDebt,
            Long monthlySavingsGoalCents,
            Integer healthScore,
            String healthBand,
            String opportunity
    ) {
    }

    public record GoalBrief(
            UUID id,
            String title,
            String category,
            BigDecimal targetAmount,
            BigDecimal currentAmount,
            int progressPercent,
            String status,
            LocalDate targetDate,
            LocalDate projectedCompletionDate
    ) {
    }

    public record GoalsView(
            int total,
            int active,
            int completed,
            BigDecimal targetAmount,
            BigDecimal currentAmount,
            int progressPercent,
            int contributions90d,
            BigDecimal contributed90d,
            int contributionMonths90d,
            Instant lastContributionAt,
            boolean consistent,
            String projectionBasis,
            List<GoalBrief> items
    ) {
    }

    public record PaperView(
            int portfolios,
            int positions,
            BigDecimal cash,
            BigDecimal investedAtCost,
            BigDecimal equityAtCost,
            String topSymbol,
            BigDecimal topPercent,
            int orders90d,
            int buys90d,
            int sells90d,
            int buysAfterRise,
            int sellsAfterDrop,
            Instant lastOrderAt,
            String basis
    ) {
    }

    public record LearningView(
            int totalLessons,
            int completedLessons,
            int percent,
            String nextLessonTitle,
            String nextLessonSlug,
            int mastered,
            int learning,
            int needsReview
    ) {
    }

    public record InsightView(
            UUID id,
            String kind,
            String severity,
            String title,
            String body,
            Map<String, Object> evidence,
            Instant generatedAt,
            Instant readAt,
            String status
    ) {
    }

    public record ConversationView(
            UUID id,
            String title,
            Instant createdAt,
            Instant updatedAt,
            int messageCount
    ) {
    }

    public record MessageView(
            UUID id,
            String role,
            String content,
            Instant createdAt
    ) {
    }

    public record PreferencesView(
            boolean proactiveInsights,
            boolean pushEnabled,
            String frequency,
            boolean pushConfigured,
            int maxInsightsPerWeek
    ) {
    }

    public record Overview(
            ProfileView profile,
            GoalsView goals,
            PaperView paper,
            LearningView learning,
            List<InsightView> insights,
            int unreadInsights,
            List<ConversationView> conversations,
            PreferencesView preferences,
            String disclaimer,
            Instant generatedAt
    ) {
    }

    public record ChatRequest(
            @NotBlank(message = "Escreva uma mensagem para a Fina.")
            @Size(max = 2000, message = "A mensagem deve ter no máximo 2000 caracteres.")
            String message,
            UUID conversationId
    ) {
    }

    public record ChatResponse(
            UUID conversationId,
            MessageView userMessage,
            MessageView message,
            boolean usedLlm,
            String intent,
            boolean redirected
    ) {
    }

    public record ConversationDetail(
            ConversationView conversation,
            List<MessageView> messages
    ) {
    }

    public record UpdatePreferencesRequest(
            Boolean proactiveInsights,
            Boolean pushEnabled,
            @Pattern(regexp = "DAILY|WEEKLY|OFF", message = "Frequência inválida.")
            String frequency
    ) {
    }

    public record RefreshResponse(
            List<InsightView> insights,
            int unreadInsights
    ) {
    }

    public record StatusView(
            boolean enabled,
            boolean aiConfigured,
            String model
    ) {
    }
}
