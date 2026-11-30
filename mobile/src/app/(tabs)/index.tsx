import { useMemo } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import { Flame, Sparkles } from "lucide-react-native";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Disclaimer } from "@/components/ui/Disclaimer";
import { ErrorState } from "@/components/ui/ErrorState";
import { Screen } from "@/components/ui/Screen";
import { DashboardSkeleton } from "@/components/dashboard/DashboardSkeleton";
import { ExploreLinks } from "@/components/dashboard/ExploreLinks";
import { HeroMissionCard } from "@/components/dashboard/HeroMissionCard";
import { MarketCard } from "@/components/dashboard/MarketCard";
import { ProgressCard } from "@/components/dashboard/ProgressCard";
import {
  useBitcoinMarket,
  useGamification,
  useLearningDashboard,
  useOnboardingProfile,
  useProgressSummary,
} from "@/features/dashboard/queries";
import { useAuthStore } from "@/stores/auth-store";
import { api } from "@/services/api/client";
import { palette, spacing } from "@/theme";
import { dateLong, dayCount, firstName, money } from "@/utils/format";
import type { LearningDashboard } from "@/types/api";

export default function DashboardScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const user = useAuthStore((state) => state.user);
  const gamificationQuery = useGamification();
  const progressQuery = useProgressSummary();
  const marketQuery = useBitcoinMarket();
  const onboardingQuery = useOnboardingProfile();
  const learningQuery = useLearningDashboard();

  const today = useMemo(() => dateLong(), []);
  const gamification = gamificationQuery.data;
  const progress = progressQuery.data;
  const market = marketQuery.data;

  const coreLoading =
    (gamificationQuery.isLoading && !gamification) ||
    (progressQuery.isLoading && !progress);
  const coreFailed =
    !gamification &&
    !progress &&
    gamificationQuery.isError &&
    progressQuery.isError;

  const refreshing =
    gamificationQuery.isRefetching ||
    progressQuery.isRefetching ||
    marketQuery.isRefetching;

  const refresh = () => {
    void Promise.all([
      gamificationQuery.refetch(),
      progressQuery.refetch(),
      marketQuery.refetch(),
      learningQuery.refetch(),
    ]);
  };

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <View style={styles.header}>
        <AppText variant="caption" color={palette.textMuted} style={styles.date}>
          {today}
        </AppText>
        <AppText variant="display">Olá, {firstName(user?.name)}.</AppText>
        <AppText variant="small" color={palette.textSecondary} style={styles.subtitle}>
          Continue sua jornada.
        </AppText>

        <View style={styles.streakRow}>
          <View style={styles.streak}>
            <Flame size={14} color={palette.accent} />
            <AppText variant="small" color={palette.textSecondary} style={styles.streakText}>
              {dayCount(gamification?.currentStreak ?? 0)}
            </AppText>
          </View>
          <View style={styles.streakDot} />
          <AppText variant="small" color={palette.textMuted}>
            melhor sequência {gamification?.bestStreak ?? 0}
          </AppText>
        </View>
      </View>

      {coreFailed ? (
        <ErrorState
          message="Não foi possível carregar seu painel agora. Verifique a conexão e tente novamente."
          onRetry={refresh}
        />
      ) : coreLoading && !gamification && !progress ? (
        <DashboardSkeleton />
      ) : (
        <View style={styles.stack}>
          <HeroMissionCard
            next={progress?.nextLesson}
            loading={progressQuery.isLoading && !progress}
            failed={progressQuery.isError && !progress}
            onRetry={() => void progressQuery.refetch()}
            onContinue={(slug) =>
              router.push({ pathname: "/aula/[slug]", params: { slug } })
            }
            onExplore={() => router.navigate("/(tabs)/aprender")}
            onSeeProgress={() => router.navigate("/(tabs)/progresso")}
          />

          {learningQuery.data ? (
            <LearningCard
              data={learningQuery.data}
              onOpen={(slug) =>
                router.push({ pathname: "/aula/[slug]", params: { slug } })
              }
              onOpenPractice={(kind, lesson, exercise) => {
                const path = kind === "BUDGET_LAB" ? "/labs/orcamento" : "/labs/reserva";
                router.push({ pathname: path, params: { lesson, exercise } } as never);
              }}
              onSnooze={(key) => {
                void api
                  .post(`/api/v1/learning/recommendations/${encodeURIComponent(key)}/snooze`, {
                    days: 7,
                  })
                  .then(() => queryClient.invalidateQueries({ queryKey: ["learning"] }))
                  .catch(() => {
                    // A recomendação continua visível.
                  });
              }}
            />
          ) : null}

          <ProgressCard
            gamification={gamification}
            progress={progress}
            loading={gamificationQuery.isLoading && !gamification}
            failed={gamificationQuery.isError && !gamification}
            onRetry={() => void gamificationQuery.refetch()}
            onOpenProgress={() => router.navigate("/(tabs)/progresso")}
          />

          {onboardingQuery.data?.completed && onboardingQuery.data.health ? (
            <Card tone="accent">
              <View style={styles.healthHeader}>
                <Sparkles size={16} color={palette.accent} />
                <AppText variant="caption" color={palette.accent}>
                  SEU PERFIL FINANCEIRO
                </AppText>
              </View>
              <AppText variant="title">
                {onboardingQuery.data.health.bandLabel} · {onboardingQuery.data.health.score ?? "—"}
              </AppText>
              <AppText variant="small" color={palette.textSecondary} style={styles.healthText}>
                {onboardingQuery.data.health.recommendation}
              </AppText>
              {onboardingQuery.data.health.emergencyFundGoalCents != null
              || onboardingQuery.data.health.monthlySavingsCents != null ? (
                <View style={styles.healthMetrics}>
                  {onboardingQuery.data.health.emergencyFundGoalCents != null ? (
                    <View style={styles.healthMetric}>
                      <AppText variant="caption" color={palette.textMuted}>
                        META DE RESERVA
                      </AppText>
                      <AppText variant="small">
                        {money(onboardingQuery.data.health.emergencyFundGoalCents / 100)}
                      </AppText>
                    </View>
                  ) : null}
                  {onboardingQuery.data.health.monthlySavingsCents != null ? (
                    <View style={styles.healthMetric}>
                      <AppText variant="caption" color={palette.textMuted}>
                        POUPANÇA/MÊS INFORMADA
                      </AppText>
                      <AppText variant="small">
                        {money(onboardingQuery.data.health.monthlySavingsCents / 100)}
                      </AppText>
                    </View>
                  ) : null}
                </View>
              ) : null}
              <Button
                label="Acompanhar metas"
                variant="secondary"
                size="sm"
                onPress={() => router.push("/metas")}
                fullWidth
                style={styles.healthButton}
              />
            </Card>
          ) : null}

          <MarketCard
            market={market}
            loading={marketQuery.isLoading && !market}
            failed={marketQuery.isError && !market}
            onRetry={() => void marketQuery.refetch()}
          />

          <ExploreLinks />

          <Disclaimer />
        </View>
      )}
    </Screen>
  );
}

function LearningCard({
  data,
  onOpen,
  onOpenPractice,
  onSnooze,
}: {
  data: LearningDashboard;
  onOpen: (slug: string) => void;
  onOpenPractice: (kind: string, lesson: string, exercise: string) => void;
  onSnooze: (key: string) => void;
}) {
  const activity = data.nextActivity;
  const practice = data.practice;
  return (
    <Card tone="accent">
      <View style={styles.learningHeader}>
        <Sparkles size={15} color={palette.accent} />
        <AppText variant="caption" color={palette.accent} style={styles.learningEyebrow}>
          APRENDIZAGEM
        </AppText>
        <AppText variant="caption" color={palette.textMuted} style={styles.learningCounts}>
          {data.mastery.mastered} dominados · {data.mastery.needsReview} revisar
        </AppText>
      </View>
      <AppText variant="title" style={styles.learningTitle}>
        {activity.title}
      </AppText>
      <AppText variant="small" color={palette.textSecondary} style={styles.learningReason}>
        {activity.reason}
      </AppText>
      {activity.lessonSlug ? (
        <Button
          label={activity.type === "REVIEW" ? "Revisar agora" : "Continuar"}
          size="sm"
          onPress={() => onOpen(activity.lessonSlug as string)}
          fullWidth
          style={styles.learningButton}
        />
      ) : practice ? (
        <Button
          label="Abrir prática"
          size="sm"
          onPress={() =>
            onOpenPractice(practice.kind, practice.lessonSlug, practice.slug)
          }
          fullWidth
          style={styles.learningButton}
        />
      ) : null}
      {data.reviews.length > 0 ? (
        <View style={styles.reviewRow}>
          <AppText variant="caption" color={palette.textMuted}>
            REVISÕES
          </AppText>
          {data.reviews.slice(0, 2).map((review) => (
            <View key={review.key} style={styles.reviewLine}>
              <Pressable
                accessibilityRole="button"
                onPress={() => onOpen(review.lessonSlug)}
                style={styles.reviewChip}
              >
                <AppText variant="caption" color={palette.textSecondary}>
                  {review.label} · {review.masteryPercent}%
                </AppText>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Adiar revisão de ${review.label}`}
                onPress={() => onSnooze(review.key)}
                hitSlop={6}
              >
                <AppText variant="caption" color={palette.textMuted} style={styles.snooze}>
                  adiar
                </AppText>
              </Pressable>
            </View>
          ))}
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingTop: spacing.sm,
    paddingBottom: spacing.lg,
  },
  date: {
    fontSize: 10,
  },
  subtitle: {
    marginTop: 2,
  },
  streakRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    marginTop: spacing.sm,
    flexWrap: "wrap",
  },
  streak: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  streakText: {
    fontSize: 11,
  },
  streakDot: {
    width: 3,
    height: 3,
    borderRadius: 2,
    backgroundColor: palette.textFaint,
    marginHorizontal: 2,
  },
  stack: {
    gap: spacing.md,
  },
  healthHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    marginBottom: spacing.xs,
  },
  healthText: {
    marginTop: spacing.xxs,
  },
  healthMetrics: {
    flexDirection: "row",
    gap: spacing.lg,
    marginTop: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: palette.border,
  },
  healthMetric: { flex: 1, gap: 2 },
  healthButton: { marginTop: spacing.sm },
  learningHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    flexWrap: "wrap",
  },
  learningEyebrow: {
    fontSize: 9,
    letterSpacing: 1,
  },
  learningCounts: {
    marginLeft: "auto",
    fontSize: 9,
  },
  learningTitle: {
    marginTop: spacing.xs,
  },
  learningReason: {
    marginTop: 3,
    lineHeight: 18,
  },
  learningButton: {
    marginTop: spacing.sm,
  },
  reviewRow: {
    marginTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: palette.border,
    paddingTop: spacing.xs,
    gap: spacing.xxs,
  },
  reviewChip: {
    paddingVertical: 2,
  },
  reviewLine: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.xs,
  },
  snooze: {
    fontSize: 9,
    textDecorationLine: "underline",
  },
});

