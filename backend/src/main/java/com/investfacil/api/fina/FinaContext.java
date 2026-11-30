package com.investfacil.api.fina;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

/**
 * Contexto financeiro agregado e limitado da Fina. Nunca contém e-mail, senha,
 * token, dados de outros usuários ou o banco inteiro. A IA recebe apenas este
 * recorte.
 */
public record FinaContext(
        UUID userId,
        String name,
        Profile profile,
        Goals goals,
        Paper paper,
        Learning learning,
        List<InsightBrief> insights
) {

    public record Profile(
            boolean hasProfile,
            String declaredGoal,
            List<String> declaredGoals,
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

    public record Goal(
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

    public record Goals(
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
            List<Goal> items
    ) {
    }

    public record Paper(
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

    public record Learning(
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

    public record InsightBrief(
            String kind,
            String severity,
            String title,
            String body,
            Instant generatedAt,
            String status
    ) {
    }
}
