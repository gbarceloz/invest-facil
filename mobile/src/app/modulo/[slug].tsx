import { Pressable, StyleSheet, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { BookOpen, Check, ChevronRight, Clock } from "lucide-react-native";
import { AppText } from "@/components/ui/AppText";
import { Card } from "@/components/ui/Card";
import { Disclaimer } from "@/components/ui/Disclaimer";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { Screen } from "@/components/ui/Screen";
import { Skeleton } from "@/components/ui/Skeleton";
import { StackHeader } from "@/components/ui/StackHeader";
import { useCompletedLessonIds, useModule } from "@/features/learning/queries";
import { palette, radii, spacing } from "@/theme";
import { zeroPad } from "@/utils/format";

export default function ModuleScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ slug?: string | string[] }>();
  const slug = Array.isArray(params.slug) ? (params.slug[0] ?? "") : (params.slug ?? "");

  const moduleQuery = useModule(slug);
  const completedQuery = useCompletedLessonIds();
  const module = moduleQuery.data;
  const completed = completedQuery.data ?? new Set<string>();

  const total = module?.lessons.length ?? 0;
  const done = module?.lessons.filter((lesson) => completed.has(lesson.id)).length ?? 0;
  const percent = total > 0 ? Math.round((done / total) * 100) : 0;

  if (moduleQuery.isLoading && !module) {
    return (
      <Screen>
        <StackHeader title="Carregando módulo" eyebrow="Trilha" />
        <Card>
          <Skeleton width="70%" height={26} />
          <Skeleton width="100%" height={14} style={{ marginTop: spacing.sm }} />
          <Skeleton width="55%" height={14} />
          <Skeleton width="100%" height={6} radius={3} style={{ marginTop: spacing.lg }} />
        </Card>
        <View style={styles.listSkeleton}>
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} width="100%" height={62} radius={radii.md} />
          ))}
        </View>
      </Screen>
    );
  }

  if (moduleQuery.isError || !module) {
    return (
      <Screen>
        <StackHeader title="Módulo" eyebrow="Trilha" />
        <ErrorState
          title="Módulo indisponível"
          message="Não foi possível carregar este módulo. Verifique a conexão e tente novamente."
          onRetry={() => void moduleQuery.refetch()}
        />
      </Screen>
    );
  }

  return (
    <Screen>
      <StackHeader title={module.title} eyebrow={module.categoryName} />

      <Card tone="accent" style={styles.hero}>
        <AppText variant="caption" color={palette.accent}>
          Módulo da trilha
        </AppText>
        <AppText variant="h1" style={styles.title}>
          {module.title}
        </AppText>
        <AppText variant="small" color={palette.textSecondary} style={styles.description}>
          {module.description}
        </AppText>

        <View style={styles.progressHeader}>
          <AppText variant="small" color={palette.textMuted}>
            {done} de {total} aulas concluídas
          </AppText>
          <AppText variant="small" color={palette.accent}>
            {percent}%
          </AppText>
        </View>
        <ProgressBar value={percent} accessibilityLabel="Progresso do módulo" />
      </Card>

      <View style={styles.lessonsHeader}>
        <AppText variant="h2">Aulas em ordem</AppText>
        <AppText variant="caption" color={palette.textMuted} style={styles.lessonCount}>
          {total} {total === 1 ? "aula" : "aulas"}
        </AppText>
      </View>

      {module.lessons.length === 0 ? (
        <EmptyState
          icon={<BookOpen size={22} color={palette.accent} />}
          title="Aulas em preparação"
          description="Este módulo ainda não tem aulas publicadas. Volte em breve."
        />
      ) : (
        <View style={styles.lessons}>
          {module.lessons.map((lesson, index) => {
            const isDone = completed.has(lesson.id);
            const unitTitle = lesson.unitSlug
              ? module.units.find((unit) => unit.slug === lesson.unitSlug)?.title
              : null;
            return (
              <Pressable
                key={lesson.id}
                accessibilityRole="button"
                accessibilityLabel={`${lesson.title}, ${lesson.estimatedMin} minutos${isDone ? ", concluída" : ""}`}
                android_ripple={{ color: "rgba(255,255,255,0.05)" }}
                onPress={() =>
                  router.push({ pathname: "/aula/[slug]", params: { slug: lesson.slug } })
                }
                style={({ pressed }) => [
                  styles.lessonRow,
                  index > 0 && styles.lessonRowDivider,
                  pressed && styles.lessonRowPressed,
                ]}
              >
                <View style={[styles.lessonNumber, isDone && styles.lessonNumberDone]}>
                  {isDone ? (
                    <Check size={14} color={palette.black} strokeWidth={3} />
                  ) : (
                    <AppText variant="caption" color={palette.textMuted} style={styles.lessonNumberText}>
                      {zeroPad(lesson.order)}
                    </AppText>
                  )}
                </View>

                <View style={styles.lessonInfo}>
                  <AppText variant="title" numberOfLines={2} style={styles.lessonTitle}>
                    {lesson.title}
                  </AppText>
                  <View style={styles.lessonMeta}>
                    <Clock size={11} color={palette.textMuted} />
                    <AppText variant="caption" color={palette.textMuted} style={styles.lessonMinutes}>
                      {lesson.estimatedMin} min
                    </AppText>
                    {unitTitle ? (
                      <AppText variant="caption" color={palette.textMuted} style={styles.doneLabel}>
                        {unitTitle}
                      </AppText>
                    ) : null}
                    {isDone ? (
                      <AppText variant="caption" color={palette.success} style={styles.doneLabel}>
                        concluída
                      </AppText>
                    ) : null}
                  </View>
                </View>

                <ChevronRight size={17} color={palette.textMuted} />
              </Pressable>
            );
          })}
        </View>
      )}

      <Disclaimer />
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: {
    marginBottom: spacing.lg,
  },
  title: {
    marginTop: spacing.xs,
  },
  description: {
    marginTop: spacing.xs,
    lineHeight: 19,
  },
  progressHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: spacing.lg,
    marginBottom: spacing.xs,
  },
  listSkeleton: {
    gap: spacing.sm,
    marginTop: spacing.lg,
  },
  lessonsHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.sm,
  },
  lessonCount: {
    fontSize: 10,
  },
  lessons: {
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.surface,
    overflow: "hidden",
  },
  lessonRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    minHeight: 66,
  },
  lessonRowDivider: {
    borderTopWidth: 1,
    borderTopColor: palette.border,
  },
  lessonRowPressed: {
    backgroundColor: "rgba(255,255,255,0.035)",
  },
  lessonNumber: {
    width: 34,
    height: 34,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.surfaceMuted,
    alignItems: "center",
    justifyContent: "center",
  },
  lessonNumberDone: {
    backgroundColor: palette.success,
    borderColor: palette.success,
  },
  lessonNumberText: {
    fontSize: 10,
    letterSpacing: 0.6,
  },
  lessonInfo: {
    flex: 1,
  },
  lessonTitle: {
    fontSize: 13,
    lineHeight: 18,
  },
  lessonMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 2,
  },
  lessonMinutes: {
    fontSize: 10,
    letterSpacing: 0.4,
  },
  doneLabel: {
    fontSize: 10,
    letterSpacing: 0.7,
    marginLeft: spacing.xs,
  },
});
