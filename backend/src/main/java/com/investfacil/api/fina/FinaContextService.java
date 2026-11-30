package com.investfacil.api.fina;

import com.investfacil.api.goals.GoalDtos;
import com.investfacil.api.goals.GoalService;
import com.investfacil.api.goals.GoalTypes;
import com.investfacil.api.learning.LearningDashboardService;
import com.investfacil.api.learning.LearningDtos;
import com.investfacil.api.onboarding.OnboardingDtos;
import com.investfacil.api.onboarding.OnboardingService;
import com.investfacil.api.paper.PaperDtos;
import com.investfacil.api.paper.PaperTradingService;
import com.investfacil.api.users.UserService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.YearMonth;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.UUID;

@Service
public class FinaContextService {

    private final UserService users;
    private final OnboardingService onboarding;
    private final GoalService goals;
    private final PaperTradingService paper;
    private final LearningDashboardService learning;
    private final FinaInsightRepository insights;

    public FinaContextService(UserService users, OnboardingService onboarding,
                              GoalService goals, PaperTradingService paper,
                              LearningDashboardService learning,
                              FinaInsightRepository insights) {
        this.users = users;
        this.onboarding = onboarding;
        this.goals = goals;
        this.paper = paper;
        this.learning = learning;
        this.insights = insights;
    }

    @Transactional(readOnly = true)
    public FinaContext build(UUID userId) {
        String name = users.require(userId).getName();
        OnboardingDtos.ProfileView profile = onboarding.get(userId);
        GoalDtos.GoalSummary summary = goals.summary(userId);
        List<GoalDtos.GoalView> goalList = goals.list(userId);
        List<GoalDtos.GoalEntryView> entries = goals.recentEntries(userId);
        PaperDtos.InsightsSnapshot paperSnapshot = paper.insightsSnapshot(userId);
        LearningDtos.LearningDashboard dashboard = safeDashboard(userId);

        Instant now = Instant.now();
        Instant since = now.minus(90, ChronoUnit.DAYS);
        List<GoalDtos.GoalEntryView> contributions = entries.stream()
                .filter(entry -> entry.kind() == GoalTypes.EntryKind.CONTRIBUTION)
                .filter(entry -> entry.occurredAt().isAfter(since))
                .toList();
        BigDecimal contributed = contributions.stream()
                .map(GoalDtos.GoalEntryView::amount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        int months = (int) contributions.stream()
                .map(entry -> YearMonth.from(entry.occurredAt().atZone(ZoneOffset.UTC)))
                .distinct()
                .count();
        Instant lastContribution = entries.stream()
                .filter(entry -> entry.kind() == GoalTypes.EntryKind.CONTRIBUTION)
                .map(GoalDtos.GoalEntryView::occurredAt)
                .max(Instant::compareTo)
                .orElse(null);

        FinaContext.Profile profileView = new FinaContext.Profile(
                profile != null && profile.completed() && profile.answers() != null,
                profile != null && profile.answers() != null && profile.answers().goal() != null
                        ? profile.answers().goal().name() : null,
                profile != null && profile.answers() != null && profile.answers().goals() != null
                        ? profile.answers().goals().stream().map(Enum::name).toList() : List.of(),
                profile != null && profile.answers() != null
                        && profile.answers().financialSituation() != null
                        ? profile.answers().financialSituation().name() : null,
                profile != null && profile.answers() != null
                        && profile.answers().knowledgeLevel() != null
                        ? profile.answers().knowledgeLevel().name() : null,
                profile != null && profile.answers() != null
                        && profile.answers().emergencyReserve() != null
                        ? profile.answers().emergencyReserve().name() : null,
                profile != null && profile.answers() != null
                        && profile.answers().highInterestDebt() != null
                        ? profile.answers().highInterestDebt().name() : null,
                profile != null && profile.health() != null
                        ? profile.health().monthlySavingsCents() : null,
                profile != null && profile.health() != null
                        ? profile.health().score() : null,
                profile != null && profile.health() != null
                        ? profile.health().band() : null,
                profile != null && profile.health() != null
                        ? profile.health().opportunity() : null);

        List<FinaContext.Goal> goalItems = goalList.stream()
                .limit(8)
                .map(goal -> new FinaContext.Goal(goal.id(), goal.title(),
                        goal.category().name(), goal.targetAmount(), goal.currentAmount(),
                        goal.progressPercent(), goal.status().name(), goal.targetDate(),
                        goal.projectedCompletionDate()))
                .toList();
        String projectionBasis = goalList.stream()
                .filter(goal -> goal.status() == GoalTypes.Status.ACTIVE)
                .map(GoalDtos.GoalView::projectionBasis)
                .findFirst().orElse("Registre aportes para gerar uma projeção.");

        FinaContext.Goals goalsView = new FinaContext.Goals(summary.total(),
                summary.active(), summary.completed(), summary.targetAmount(),
                summary.currentAmount(), summary.progressPercent(), contributions.size(),
                contributed, months, lastContribution,
                contributions.size() >= 3 && months >= 2, projectionBasis, goalItems);

        FinaContext.Paper paperView = new FinaContext.Paper(
                paperSnapshot.portfolios(), paperSnapshot.positions(),
                paperSnapshot.cash(), paperSnapshot.investedAtCost(),
                paperSnapshot.equityAtCost(), paperSnapshot.topSymbol(),
                paperSnapshot.topPercent(), paperSnapshot.orders90d(),
                paperSnapshot.buys90d(), paperSnapshot.sells90d(),
                paperSnapshot.buysAfterRise(), paperSnapshot.sellsAfterDrop(),
                paperSnapshot.lastOrderAt(), paperSnapshot.basis());

        LearningDtos.TrackProgress track = dashboard == null ? null : dashboard.track();
        LearningDtos.MasterySummary mastery = dashboard == null ? null : dashboard.mastery();
        FinaContext.Learning learningView = new FinaContext.Learning(
                track == null ? 0 : track.totalLessons(),
                track == null ? 0 : track.completedLessons(),
                track == null ? 0 : track.percent(),
                dashboard == null || dashboard.nextLesson() == null ? null
                        : dashboard.nextLesson().title(),
                dashboard == null || dashboard.nextLesson() == null ? null
                        : dashboard.nextLesson().slug(),
                mastery == null ? 0 : mastery.mastered(),
                mastery == null ? 0 : mastery.learning(),
                mastery == null ? 0 : mastery.needsReview());

        List<FinaContext.InsightBrief> recent = insights
                .findTop20ByUserIdOrderByGeneratedAtDesc(userId).stream()
                .limit(3)
                .map(item -> new FinaContext.InsightBrief(item.getKind(),
                        item.getSeverity(), item.getTitle(), item.getBody(),
                        item.getGeneratedAt(), item.getStatus()))
                .toList();

        return new FinaContext(userId, name, profileView, goalsView, paperView,
                learningView, recent);
    }

    private LearningDtos.LearningDashboard safeDashboard(UUID userId) {
        try {
            return learning.dashboard(userId);
        } catch (RuntimeException ex) {
            return null;
        }
    }
}
