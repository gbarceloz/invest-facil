import { useMemo } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import {
  Award,
  BookOpen,
  ChevronRight,
  Flame,
  Lock,
  Sparkles,
  Target,
  Trophy,
} from "lucide-react-native";
import { AppText } from "@/components/ui/AppText";
import { Card } from "@/components/ui/Card";
import { Disclaimer } from "@/components/ui/Disclaimer";
import { ErrorState } from "@/components/ui/ErrorState";
import { Screen } from "@/components/ui/Screen";
import { ScreenHeader } from "@/components/ui/ScreenHeader";
import { SectionTitle } from "@/components/ui/SectionTitle";
import { Skeleton } from "@/components/ui/Skeleton";
import { StatTile } from "@/components/ui/StatTile";
import { LevelRing } from "@/components/progress/LevelRing";
import {
  useGamification,
  useProgressSummary,
  useXpHistory,
} from "@/features/dashboard/queries";
import { palette, radii, spacing } from "@/theme";
import {
  XP_REASON_LABEL,
  dateShort,
  dayCount,
  formatXp,
  relativeTime,
} from "@/utils/format";
import type { Achievement } from "@/types/api";

export default function ProgressScreen() {
  const router = useRouter();
  const gamificationQuery = useGamification();
  const progressQuery = useProgressSummary();
  const xpQuery = useXpHistory();

  const gamification = gamificationQuery.data;
  const progress = progressQuery.data;
  const xpHistory = xpQuery.data ?? [];

  const achievements = useMemo(
    () =>
      [...(gamification?.achievements ?? [])].sort(
        (a, b) => Number(b.unlocked) - Number(a.unlocked),
      ),
    [gamification?.achievements],
  );

  const loading =
    (gamificationQuery.isLoading && !gamification) ||
    (progressQuery.isLoading && !progress);
  const failed =
    !gamification && !progress && gamificationQuery.isError && progressQuery.isError;
  const refreshing =
    gamificationQuery.isRefetching || progressQuery.isRefetching || xpQuery.isRefetching;

  const refresh = () => {
    void Promise.all([
      gamificationQuery.refetch(),
      progressQuery.refetch(),
      xpQuery.refetch(),
    ]);
  };

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <ScreenHeader
        eyebrow="Evolução real"
        title="Seu progresso"
        description="Conhecimento, consistência e prática — sem confundir XP com dinheiro."
      />

      {failed ? (
        <ErrorState
          message="Não foi possível carregar seu progresso. Verifique a conexão e tente novamente."
          onRetry={refresh}
        />
      ) : loading ? (
        <ProgressSkeleton />
      ) : (
        <View style={styles.stack}>
          <Card>
            <View style={styles.ringWrap}>
              <LevelRing
                percent={gamification?.progressPercent ?? 0}
                level={gamification?.level.number ?? 1}
                xp={gamification?.xp ?? 0}
              />
            </View>
            <AppText variant="h2" align="center" style={styles.levelName}>
              {gamification?.level.name ?? "Curioso"}
            </AppText>
            <AppText variant="small" color={palette.textMuted} align="center" style={styles.levelHint}>
              {gamification
                ? `${formatXp(gamification.xp)} acumulados · ${formatXp(gamification.xpToNextLevel)} para o próximo nível`
                : "Comece com uma aula de 4 minutos"}
            </AppText>

            <View style={styles.ringStats}>
              <MiniStat value={String(progress?.completedLessons ?? 0)} label="aulas" />
              <MiniStat value={String(progress?.quizAttempts ?? 0)} label="quizzes" />
              <MiniStat value={String(gamification?.bestStreak ?? 0)} label="melhor sequência" />
            </View>
          </Card>

          <View style={styles.statsGrid}>
            <StatTile
              label="Conhecimento"
              value={`${progress?.quizAverage ?? 0}%`}
              hint="média nos quizzes"
              icon={<Target size={15} color={palette.accent} />}
            />
            <StatTile
              label="Progresso"
              value={`${progress?.completedLessons ?? 0}/${progress?.totalLessons ?? 0}`}
              hint="aulas concluídas"
              icon={<BookOpen size={15} color={palette.accent} />}
            />
            <StatTile
              label="Consistência"
              value={dayCount(progress?.currentStreak ?? 0)}
              hint={`melhor: ${progress?.bestStreak ?? 0}`}
              icon={<Flame size={15} color={palette.accent} />}
              tone="accent"
            />
            <StatTile
              label="Conquistas"
              value={`${gamification?.achievementsUnlocked ?? 0}/${gamification?.achievementsTotal ?? 0}`}
              hint="desbloqueadas"
              icon={<Trophy size={15} color={palette.accent} />}
            />
          </View>

          <View>
            <SectionTitle title="Conquistas" />
            {achievements.length === 0 ? (
              <EmptyAchievements />
            ) : (
              <Card padded={false} style={styles.listCard}>
                {achievements.map((achievement, index) => (
                  <AchievementRow
                    key={achievement.id}
                    achievement={achievement}
                    first={index === 0}
                  />
                ))}
              </Card>
            )}
          </View>

          {progress?.recent?.length ? (
            <View>
              <SectionTitle title="Atividade recente" />
              <Card padded={false} style={styles.listCard}>
                {progress.recent.slice(0, 6).map((activity, index) => (
                  <Pressable
                    key={`${activity.lessonId}-${activity.completedAt}`}
                    accessibilityRole="button"
                    accessibilityLabel={`Revisar ${activity.lessonTitle}`}
                    onPress={() =>
                      router.push({
                        pathname: "/aula/[slug]",
                        params: { slug: activity.lessonSlug },
                      })
                    }
                    android_ripple={{ color: "rgba(255,255,255,0.05)" }}
                    style={({ pressed }) => [
                      styles.row,
                      index > 0 && styles.rowDivider,
                      pressed && styles.rowPressed,
                    ]}
                  >
                    <View style={styles.rowIcon}>
                      <BookOpen size={15} color={palette.accent} />
                    </View>
                    <View style={styles.rowText}>
                      <AppText variant="small" numberOfLines={2} style={styles.rowTitle}>
                        {activity.lessonTitle}
                      </AppText>
                      <AppText variant="caption" color={palette.textMuted} style={styles.rowMeta}>
                        {relativeTime(activity.completedAt)}
                      </AppText>
                    </View>
                    <ChevronRight size={15} color={palette.textMuted} />
                  </Pressable>
                ))}
              </Card>
            </View>
          ) : null}

          <View>
            <SectionTitle title="Histórico de XP" />
            {xpQuery.isError ? (
              <AppText variant="small" color={palette.textMuted}>
                Não foi possível carregar o histórico de XP agora.
              </AppText>
            ) : xpHistory.length === 0 ? (
              <Card>
                <AppText variant="small" color={palette.textMuted}>
                  Seu primeiro XP aparece aqui depois da primeira aula concluída.
                </AppText>
              </Card>
            ) : (
              <Card padded={false} style={styles.listCard}>
                {xpHistory.slice(0, 12).map((entry, index) => (
                  <View
                    key={`${entry.createdAt}-${index}`}
                    style={[styles.row, index > 0 && styles.rowDivider]}
                  >
                    <View style={[styles.rowIcon, styles.xpIcon]}>
                      <Sparkles size={14} color={palette.accent} />
                    </View>
                    <View style={styles.rowText}>
                      <AppText variant="small" style={styles.rowTitle}>
                        {XP_REASON_LABEL[entry.reason] ?? entry.reason}
                      </AppText>
                      <AppText variant="caption" color={palette.textMuted} style={styles.rowMeta}>
                        {dateShort(entry.createdAt)}
                      </AppText>
                    </View>
                    <AppText variant="label" color={palette.accent}>
                      +{entry.amount} XP
                    </AppText>
                  </View>
                ))}
              </Card>
            )}
          </View>

          <Disclaimer />
        </View>
      )}
    </Screen>
  );
}

function MiniStat({ value, label }: { value: string; label: string }) {
  return (
    <View style={styles.miniStat}>
      <AppText variant="h2" style={styles.miniValue}>
        {value}
      </AppText>
      <AppText variant="caption" color={palette.textMuted} style={styles.miniLabel}>
        {label}
      </AppText>
    </View>
  );
}

function AchievementRow({
  achievement,
  first,
}: {
  achievement: Achievement;
  first: boolean;
}) {
  return (
    <View style={[styles.row, !first && styles.rowDivider]}>
      <View
        style={[
          styles.rowIcon,
          achievement.unlocked ? styles.achievementUnlocked : styles.achievementLocked,
        ]}
      >
        {achievement.unlocked ? (
          <Award size={16} color={palette.accent} />
        ) : (
          <Lock size={14} color={palette.textMuted} />
        )}
      </View>
      <View style={styles.rowText}>
        <AppText
          variant="small"
          color={achievement.unlocked ? palette.text : palette.textMuted}
          numberOfLines={1}
          style={styles.rowTitle}
        >
          {achievement.name}
        </AppText>
        <AppText variant="caption" color={palette.textMuted} numberOfLines={2} style={styles.rowMeta}>
          {achievement.description}
        </AppText>
      </View>
      <AppText
        variant="caption"
        color={achievement.unlocked ? palette.accent : palette.textFaint}
        style={styles.reward}
      >
        +{achievement.xpReward} XP
      </AppText>
    </View>
  );
}

function EmptyAchievements() {
  return (
    <Card>
      <AppText variant="small" color={palette.textMuted}>
        As conquistas aparecem conforme você conclui aulas e quizzes.
      </AppText>
    </Card>
  );
}

function ProgressSkeleton() {
  return (
    <View style={styles.stack}>
      <Card>
        <Skeleton width={168} height={168} radius={84} style={{ alignSelf: "center" }} />
        <Skeleton width="45%" height={22} style={{ alignSelf: "center", marginTop: spacing.md }} />
        <Skeleton width="70%" height={12} style={{ alignSelf: "center", marginTop: spacing.xs }} />
        <Skeleton width="100%" height={54} style={{ marginTop: spacing.lg }} />
      </Card>
      <View style={styles.statsGrid}>
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} width="48%" height={92} radius={radii.md} />
        ))}
      </View>
      <Skeleton width="100%" height={180} radius={radii.lg} />
    </View>
  );
}

const styles = StyleSheet.create({
  stack: {
    gap: spacing.lg,
  },
  ringWrap: {
    alignItems: "center",
  },
  levelName: {
    marginTop: spacing.md,
  },
  levelHint: {
    marginTop: spacing.xxs,
    lineHeight: 17,
  },
  ringStats: {
    flexDirection: "row",
    marginTop: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: palette.border,
    paddingTop: spacing.md,
  },
  miniStat: {
    flex: 1,
    alignItems: "center",
  },
  miniValue: {
    fontSize: 17,
  },
  miniLabel: {
    fontSize: 10,
    letterSpacing: 0.7,
  },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  listCard: {
    overflow: "hidden",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    minHeight: 62,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  rowDivider: {
    borderTopWidth: 1,
    borderTopColor: palette.border,
  },
  rowPressed: {
    backgroundColor: "rgba(255,255,255,0.035)",
  },
  rowIcon: {
    width: 36,
    height: 36,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.surfaceMuted,
    alignItems: "center",
    justifyContent: "center",
  },
  achievementUnlocked: {
    borderColor: palette.accentBorder,
    backgroundColor: palette.accentWash,
  },
  achievementLocked: {
    opacity: 0.75,
  },
  xpIcon: {
    borderColor: palette.accentBorder,
    backgroundColor: palette.accentWash,
  },
  rowText: {
    flex: 1,
  },
  rowTitle: {
    fontSize: 12,
    lineHeight: 17,
  },
  rowMeta: {
    fontSize: 10,
    lineHeight: 13,
    marginTop: 1,
  },
  reward: {
    fontSize: 10,
    letterSpacing: 0.4,
  },
});

