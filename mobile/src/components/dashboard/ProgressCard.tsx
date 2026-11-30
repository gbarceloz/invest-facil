import { StyleSheet, View } from "react-native";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { SectionTitle } from "@/components/ui/SectionTitle";
import { Skeleton } from "@/components/ui/Skeleton";
import { palette, radii, spacing } from "@/theme";
import { formatXp, zeroPad } from "@/utils/format";
import type { GamificationSummary, ProgressSummary } from "@/types/api";

interface ProgressCardProps {
  gamification: GamificationSummary | undefined;
  progress: ProgressSummary | undefined;
  loading: boolean;
  failed: boolean;
  onRetry: () => void;
  onOpenProgress: () => void;
}

export function ProgressCard({
  gamification,
  progress,
  loading,
  failed,
  onRetry,
  onOpenProgress,
}: ProgressCardProps) {
  return (
    <Card>
      <SectionTitle
        title="Seu progresso"
        actionLabel="Ver detalhes"
        onAction={onOpenProgress}
      />

      {failed ? (
        <View style={styles.errorBlock}>
          <AppText variant="small" color={palette.textSecondary}>
            Não foi possível carregar seu nível agora.
          </AppText>
          <Button
            label="Tentar novamente"
            variant="ghost"
            size="sm"
            onPress={onRetry}
            style={styles.retry}
          />
        </View>
      ) : loading || !gamification ? (
        <View style={styles.loading}>
          <Skeleton width={52} height={52} radius={radii.md} />
          <View style={styles.loadingText}>
            <Skeleton width="55%" height={16} />
            <Skeleton width="80%" height={12} />
            <Skeleton width="100%" height={6} radius={3} />
          </View>
        </View>
      ) : (
        <>
          <View style={styles.levelRow}>
            <View style={styles.levelTile}>
              <AppText variant="caption" color={palette.accent} style={styles.levelLabel}>
                Nível
              </AppText>
              <AppText variant="h2" color={palette.accent} style={styles.levelNumber}>
                {zeroPad(gamification.level.number)}
              </AppText>
            </View>

            <View style={styles.levelInfo}>
              <AppText variant="title">{gamification.level.name}</AppText>
              <AppText variant="small" color={palette.textMuted} style={styles.xp}>
                {formatXp(gamification.xp)} acumulados
              </AppText>
              <ProgressBar
                value={gamification.progressPercent}
                accessibilityLabel="Progresso para o próximo nível"
              />
              <AppText variant="small" color={palette.textFaint} style={styles.nextLevel}>
                {formatXp(gamification.xpToNextLevel)} para o próximo nível
              </AppText>
            </View>
          </View>

          <View style={styles.stats}>
            <Stat
              value={String(progress?.completedLessons ?? 0)}
              label="missões"
              first
            />
            <Stat value={`${progress?.quizAverage ?? 0}%`} label="quiz médio" />
            <Stat
              value={`${gamification.achievementsUnlocked}/${gamification.achievementsTotal}`}
              label="conquistas"
            />
          </View>
        </>
      )}
    </Card>
  );
}

function Stat({ value, label, first = false }: { value: string; label: string; first?: boolean }) {
  return (
    <View style={[styles.stat, !first && styles.statDivider]}>
      <AppText variant="h2" style={styles.statValue}>
        {value}
      </AppText>
      <AppText variant="caption" color={palette.textMuted} style={styles.statLabel}>
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  errorBlock: {
    paddingTop: spacing.sm,
    gap: spacing.xs,
  },
  retry: {
    alignSelf: "flex-start",
    paddingHorizontal: 0,
  },
  loading: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingTop: spacing.sm,
  },
  loadingText: {
    flex: 1,
    gap: spacing.xs,
  },
  levelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  levelTile: {
    width: 58,
    height: 58,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: palette.accentBorder,
    backgroundColor: palette.accentWash,
    alignItems: "center",
    justifyContent: "center",
  },
  levelLabel: {
    fontSize: 10,
    letterSpacing: 1,
  },
  levelNumber: {
    fontSize: 20,
    lineHeight: 24,
  },
  levelInfo: {
    flex: 1,
    gap: 3,
  },
  xp: {
    marginBottom: 4,
  },
  nextLevel: {
    marginTop: 4,
    fontSize: 10,
  },
  stats: {
    flexDirection: "row",
    marginTop: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: palette.border,
    paddingTop: spacing.md,
  },
  stat: {
    flex: 1,
    alignItems: "center",
  },
  statDivider: {
    borderLeftWidth: 1,
    borderLeftColor: palette.border,
  },
  statValue: {
    fontSize: 17,
    lineHeight: 22,
  },
  statLabel: {
    marginTop: 2,
    fontSize: 10,
    letterSpacing: 0.9,
  },
});

