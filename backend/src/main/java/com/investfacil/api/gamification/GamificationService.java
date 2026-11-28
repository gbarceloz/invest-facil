package com.investfacil.api.gamification;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class GamificationService {

    public static final String REASON_LESSON = "LESSON_COMPLETED";
    public static final String REASON_QUIZ = "QUIZ_PASSED";
    public static final String REASON_SIMULATION = "SIMULATION_SAVED";
    public static final String REASON_ACHIEVEMENT = "ACHIEVEMENT";

    private static final List<Level> LEVELS = List.of(
            new Level(1, "Curioso", 0),
            new Level(2, "Explorador", 300),
            new Level(3, "Analista", 800),
            new Level(4, "Estrategista", 1500),
            new Level(5, "Investidor Consciente", 2500),
            new Level(6, "Mestre", 4000)
    );

    private record Level(int number, String name, int minXp) {
    }

    private final XpLedgerRepository xp;
    private final AchievementRepository achievements;
    private final UserAchievementRepository userAchievements;
    private final ProgressMetrics metrics;
    private final StreakService streaks;
    private final QuizLivesService lives;
    private final com.investfacil.api.notifications.PushNotificationService push;

    public GamificationService(XpLedgerRepository xp, AchievementRepository achievements,
                               UserAchievementRepository userAchievements, ProgressMetrics metrics,
                               StreakService streaks, QuizLivesService lives,
                               com.investfacil.api.notifications.PushNotificationService push) {
        this.xp = xp;
        this.achievements = achievements;
        this.userAchievements = userAchievements;
        this.metrics = metrics;
        this.streaks = streaks;
        this.lives = lives;
        this.push = push;
    }

    /**
     * Concede XP uma única vez por (usuário, aula, motivo) graças ao índice
     * único parcial criado na V3. Chamadas repetidas são idempotentes.
     */
    @Transactional
    public int awardXp(UUID userId, int amount, String reason, UUID lessonId) {
        Level levelBefore = levelFor(xp.totalXp(userId));
        if (amount > 0) {
            boolean already = lessonId != null
                    && (REASON_LESSON.equals(reason) || REASON_QUIZ.equals(reason))
                    && xp.existsByUserIdAndLessonIdAndReason(userId, lessonId, reason);
            if (!already) {
                XpLedger entry = new XpLedger();
                entry.setUserId(userId);
                entry.setAmount(amount);
                entry.setReason(reason);
                entry.setLessonId(lessonId);
                try {
                    xp.save(entry);
                } catch (DataIntegrityViolationException ignored) {
                    // Corrida entre duas requisições: o índice único garante 1 concessão.
                }
            }
            evaluateAchievements(userId);
        }
        int total = xp.totalXp(userId);
        Level levelAfter = levelFor(total);
        if (levelAfter.number() > levelBefore.number()) {
            push.levelUp(userId, levelAfter.name());
        }
        return total;
    }

    @Transactional
    public void unlockByCode(UUID userId, String code) {
        Level before = levelFor(xp.totalXp(userId));
        unlock(userId, code);
        evaluateAchievements(userId);
        Level after = levelFor(xp.totalXp(userId));
        if (after.number() > before.number()) {
            push.levelUp(userId, after.name());
        }
    }

    @Transactional(readOnly = true)
    public GamificationDtos.GamificationSummary summary(UUID userId) {
        int totalXp = xp.totalXp(userId);
        Level level = levelFor(totalXp);
        Level next = nextLevel(level);
        StreakService.StreakView streak = streaks.view(userId);
        int fichas = lives.balance(userId);
        int fichasMax = lives.max();
        Map<UUID, UserAchievement> unlocked = userAchievements.findByUser(userId).stream()
                .collect(Collectors.toMap(ua -> ua.getId().getAchievementId(), Function.identity()));
        List<GamificationDtos.AchievementView> views = achievements.findAllByOrderByXpRewardAsc()
                .stream()
                .map(achievement -> new GamificationDtos.AchievementView(
                        achievement.getId(), achievement.getCode(), achievement.getName(),
                        achievement.getDescription(), achievement.getXpReward(),
                        unlocked.containsKey(achievement.getId()),
                        unlocked.containsKey(achievement.getId())
                                ? unlocked.get(achievement.getId()).getUnlockedAt() : null))
                .toList();
        int progress = next == null ? 100
                : Math.min(100, Math.max(0,
                (int) Math.round((totalXp - level.minXp()) * 100.0 / (next.minXp() - level.minXp()))));
        return new GamificationDtos.GamificationSummary(
                totalXp,
                new GamificationDtos.LevelView(level.number(), level.name(), level.minXp(),
                        next != null ? next.minXp() : null),
                next != null ? Math.max(0, next.minXp() - totalXp) : 0,
                progress,
                streak.current(),
                streak.best(),
                unlocked.size(),
                views.size(),
                views,
                fichas,
                fichasMax,
                lives.passThresholdPercent(),
                new GamificationDtos.StreakView(streak.current(), streak.best(),
                        streak.lastActivityDate(), streak.timezone()));
    }

    @Transactional(readOnly = true)
    public List<GamificationDtos.XpEntry> xpHistory(UUID userId) {
        return xp.findTop20ByUserIdOrderByCreatedAtDesc(userId).stream()
                .map(entry -> new GamificationDtos.XpEntry(entry.getAmount(), entry.getReason(),
                        entry.getLessonId(), entry.getCreatedAt()))
                .toList();
    }

    @Transactional
    public void evaluateAchievements(UUID userId) {
        List<Achievement> all = achievements.findAllByOrderByXpRewardAsc();
        Set<UUID> unlocked = userAchievements.findByUser(userId).stream()
                .map(ua -> ua.getId().getAchievementId())
                .collect(Collectors.toCollection(HashSet::new));
        int totalXp = xp.totalXp(userId);
        for (Achievement achievement : all) {
            if (unlocked.contains(achievement.getId())) {
                continue;
            }
            if (!meetsCondition(achievement.getCode(), userId, totalXp)) {
                continue;
            }
            UserAchievement userAchievement = new UserAchievement();
            userAchievement.setId(new UserAchievementId(userId, achievement.getId()));
            userAchievements.save(userAchievement);
            unlocked.add(achievement.getId());
            if (achievement.getXpReward() > 0) {
                XpLedger entry = new XpLedger();
                entry.setUserId(userId);
                entry.setAmount(achievement.getXpReward());
                entry.setReason(REASON_ACHIEVEMENT);
                xp.save(entry);
                totalXp += achievement.getXpReward();
            }
            push.achievement(userId, achievement.getCode(), achievement.getName());
        }
    }

    private void unlock(UUID userId, String code) {
        Achievement achievement = achievements.findByCode(code).orElse(null);
        if (achievement == null || userAchievements.existsForUser(userId, achievement.getId())) {
            return;
        }
        UserAchievement userAchievement = new UserAchievement();
        userAchievement.setId(new UserAchievementId(userId, achievement.getId()));
        userAchievements.save(userAchievement);
        if (achievement.getXpReward() > 0) {
            XpLedger entry = new XpLedger();
            entry.setUserId(userId);
            entry.setAmount(achievement.getXpReward());
            entry.setReason(REASON_ACHIEVEMENT);
            xp.save(entry);
        }
    }

    private boolean meetsCondition(String code, UUID userId, int totalXp) {
        return switch (code) {
            case "FIRST_LESSON" -> metrics.completedLessons(userId) >= 1;
            case "FIRST_QUIZ" -> metrics.quizAttempts(userId) >= 1;
            // Fonte de verdade do streak: tabela de dias válidos, nunca xp_ledger.
            case "STREAK_7" -> streaks.current(userId) >= 7;
            case "QUIZ_MASTER" -> metrics.averageQuizPercent(userId) >= 80
                    && metrics.quizAttempts(userId) >= 3;
            case "MODULE_FINISHED" -> metrics.hasCompletedAnyModule(userId);
            case "XP_1000" -> totalXp >= 1000;
            default -> false;
        };
    }

    private static Level levelFor(int totalXp) {
        Level current = LEVELS.get(0);
        for (Level level : LEVELS) {
            if (totalXp >= level.minXp()) {
                current = level;
            }
        }
        return current;
    }

    private static Level nextLevel(Level current) {
        for (Level level : LEVELS) {
            if (level.minXp() > current.minXp()) {
                return level;
            }
        }
        return null;
    }
}
