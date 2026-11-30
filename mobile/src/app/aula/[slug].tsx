import { useEffect, useRef, useState } from "react";
import {
  AppState,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Sparkles,
  X,
} from "lucide-react-native";
import { GlowBackdrop } from "@/components/brand/GlowBackdrop";
import { AppText } from "@/components/ui/AppText";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Disclaimer } from "@/components/ui/Disclaimer";
import { ErrorState } from "@/components/ui/ErrorState";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { Skeleton } from "@/components/ui/Skeleton";
import { LessonVideo, VideoUnavailable } from "@/components/learning/LessonVideo";
import { MarkdownLite } from "@/components/learning/MarkdownLite";
import { PracticeExercises } from "@/components/learning/PracticeExercises";
import { useProgressSummary } from "@/features/dashboard/queries";
import {
  canStartQuiz,
  hasAdvancedProgress,
} from "@/features/learning/quiz-gate";
import { api, ApiError } from "@/services/api/client";
import { palette, radii, spacing } from "@/theme";
import type {
  CompleteLessonResponse,
  LessonDetail,
  LessonStatus,
  VideoInfo,
  VideoProgressResponse,
} from "@/types/api";

export default function LessonScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const params = useLocalSearchParams<{ slug?: string | string[] }>();
  const slug = Array.isArray(params.slug) ? (params.slug[0] ?? "") : (params.slug ?? "");

  const [justCompleted, setJustCompleted] = useState<CompleteLessonResponse | null>(null);
  const [videoError, setVideoError] = useState(false);
  const [videoWatchedLocal, setVideoWatchedLocal] = useState(false);
  const [pendingVideo, setPendingVideo] = useState<{
    position: number;
    duration: number;
  } | null>(null);
  const videoRetry = useRef(0);
  const videoPosition = useRef(0);
  const videoDuration = useRef(0);

  const lessonQuery = useQuery({
    queryKey: ["content", "lesson", slug],
    queryFn: () => api.get<LessonDetail>(`/api/v1/content/lessons/${slug}`),
    enabled: !!slug,
    staleTime: 5 * 60_000,
  });

  const lesson = lessonQuery.data;
  const progressQuery = useProgressSummary();

  const statusQuery = useQuery({
    queryKey: ["progress", "lesson", lesson?.id],
    queryFn: () => api.get<LessonStatus>(`/api/v1/progress/lessons/${lesson?.id}`),
    enabled: !!lesson?.id,
    staleTime: 15_000,
  });

  const videoQuery = useQuery({
    queryKey: ["content", "lesson", slug, "video"],
    queryFn: () => api.get<VideoInfo>(`/api/v1/content/lessons/${slug}/video`),
    enabled: !!slug && (lesson?.hasVideo ?? false),
    retry: false,
    staleTime: 10 * 60_000,
    // Renova a URL assinada antes do vencimento informado pelo backend. Sem
    // expiresAt (DEMO/EXTERNAL), mantém o intervalo curto de segurança.
    refetchInterval: (query) => {
      const data = query.state.data;
      if (!data?.expiresAt) return 45 * 60_000;
      const remaining = new Date(data.expiresAt).getTime() - Date.now() - 60_000;
      return Math.max(15_000, Math.min(remaining, 45 * 60_000));
    },
  });

  useEffect(() => {
    if (videoQuery.dataUpdatedAt > 0) {
      videoRetry.current = 0;
      setVideoError(false);
    }
  }, [videoQuery.dataUpdatedAt]);

  const completeMutation = useMutation({
    mutationFn: async () => {
      if (!lesson) throw new ApiError(404, "LESSON_MISSING", "Aula não encontrada.");
      return api.post<CompleteLessonResponse>(`/api/v1/progress/lessons/${lesson.id}`);
    },
    onSuccess: (data) => {
      setJustCompleted(data);
      void queryClient.invalidateQueries({ queryKey: ["progress"] });
      void queryClient.invalidateQueries({ queryKey: ["gamification"] });
      void queryClient.invalidateQueries({ queryKey: ["progress", "lesson", lesson?.id] });
    },
  });

  const videoProgressMutation = useMutation({
    mutationFn: ({ position, duration }: { position: number; duration: number }) =>
      api.post<VideoProgressResponse>(`/api/v1/progress/lessons/${lesson?.id}/video`, {
        watched: true,
        positionSeconds: Math.max(0, Math.round(position)),
        durationSeconds: Math.max(0, Math.round(duration)),
      }),
    onSuccess: (data) => {
      setVideoWatchedLocal(true);
      setPendingVideo(null);
      queryClient.setQueryData<LessonStatus>(
        ["progress", "lesson", lesson?.id],
        (current) =>
          current
            ? {
                ...current,
                videoWatched: data.watched,
                fichas: data.fichas,
                fichasMax: data.fichasMax,
                canStartQuiz: data.fichas > 0,
              }
            : current,
      );
      void queryClient.invalidateQueries({ queryKey: ["progress", "lesson", lesson?.id] });
      void queryClient.invalidateQueries({ queryKey: ["gamification"] });
    },
  });

  useEffect(() => {
    if (!lesson?.id) return;
    void api
      .post("/api/v1/learning/events", {
        eventType: "LESSON_STARTED",
        lessonId: lesson.id,
      })
      .catch(() => {
        // Analytics é melhor esforço; não bloqueia a aula.
      });
  }, [lesson?.id]);

  useEffect(() => {
    if (!lesson?.id) return;
    const lessonId = lesson.id;
    const savePosition = () => {
      const position = Math.round(videoPosition.current);
      if (position < 2) return;
      void api
        .post<VideoProgressResponse>(`/api/v1/progress/lessons/${lessonId}/video`, {
          watched: false,
          positionSeconds: position,
          durationSeconds: Math.max(0, Math.round(videoDuration.current)),
        })
        .catch(() => {
          // Retomada é melhor esforço; não bloqueia a saída da aula.
        });
    };
    const subscription = AppState.addEventListener("change", (state) => {
      if (state !== "active") savePosition();
    });
    return () => {
      subscription.remove();
      savePosition();
    };
  }, [lesson?.id]);

  const completed =
    statusQuery.data?.completed ??
    progressQuery.data?.completedLessonIds.includes(lesson?.id ?? "") ??
    false;

  const close = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/(tabs)/aprender");
  };

  const nextLesson = progressQuery.data?.nextLesson;
  const hasNext = !!nextLesson && nextLesson.slug !== slug;
  const status = statusQuery.data;
  const requiresVideo = lesson?.contentType === "VIDEO";
  const advancedProgress = hasAdvancedProgress(status);
  const legacyWithoutVideo = !!status && !advancedProgress && videoQuery.isError;
  const videoWatched =
    !requiresVideo ||
    videoWatchedLocal ||
    completed ||
    status?.videoWatched === true ||
    legacyWithoutVideo;
  const quizPassed = completed || status?.quizPassed === true;
  const quizUnlocked =
    !requiresVideo ? (status?.fichas ?? 1) > 0 && (lesson?.hasQuiz ?? false) : canStartQuiz(status);
  const fichas = status?.fichas;
  const noFichas = fichas === 0;
  const showCompleteButton = requiresVideo && (advancedProgress
    ? quizPassed && !completed
    : !completed);
  const quizLabel = completed
    ? "Revisar quiz"
    : noFichas
      ? "Sem fichas para o quiz"
      : advancedProgress && !videoWatched
        ? "Assista ao vídeo para liberar o quiz"
        : quizPassed
          ? "Refazer quiz · +30 XP"
          : "Fazer quiz · +30 XP";

  if (lessonQuery.isLoading && !lesson) {
    return (
      <SafeAreaView edges={["top", "bottom"]} style={styles.safe}>
        <GlowBackdrop />
        <LessonHeader progress={0} onClose={close} />
        <View style={styles.loadingContent}>
          <Skeleton width={150} height={12} />
          <Skeleton width="85%" height={30} />
          <Skeleton width="55%" height={14} />
          <Skeleton width="100%" height={190} radius={radii.md} style={{ marginTop: spacing.md }} />
          <Skeleton width="100%" height={16} />
          <Skeleton width="94%" height={16} />
          <Skeleton width="78%" height={16} />
        </View>
      </SafeAreaView>
    );
  }

  if (lessonQuery.isError || !lesson) {
    return (
      <SafeAreaView edges={["top", "bottom"]} style={styles.safe}>
        <GlowBackdrop />
        <LessonHeader progress={0} onClose={close} />
        <View style={styles.errorWrap}>
          <ErrorState
            title="Aula indisponível"
            message={
              lessonQuery.error instanceof ApiError
                ? lessonQuery.error.message
                : "Não foi possível carregar esta aula."
            }
            onRetry={() => void lessonQuery.refetch()}
          />
        </View>
      </SafeAreaView>
    );
  }

  const video = videoQuery.data;

  return (
    <SafeAreaView edges={["top", "bottom"]} style={styles.safe}>
      <GlowBackdrop />

      <LessonHeader progress={progressQuery.data?.percent ?? 0} onClose={close} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scroll}
      >
        <View style={styles.content}>
          <AppText variant="caption" color={palette.accent} style={styles.eyebrow}>
            {lesson.categoryName} · Aula {lesson.order}
          </AppText>
          <AppText variant="display" style={styles.title}>
            {lesson.title}
          </AppText>

          <View style={styles.metaRow}>
            <View style={styles.meta}>
              <Clock size={12} color={palette.textMuted} />
              <AppText variant="caption" color={palette.textMuted} style={styles.metaText}>
                {lesson.estimatedMin} min
              </AppText>
            </View>
            <View style={styles.meta}>
              <BookOpen size={12} color={palette.textMuted} />
              <AppText
                variant="caption"
                color={palette.textMuted}
                numberOfLines={1}
                style={styles.metaText}
              >
                {lesson.moduleTitle}
              </AppText>
            </View>
            {completed ? (
              <View style={styles.completedBadge}>
                <CheckCircle2 size={12} color={palette.success} />
                <AppText variant="caption" color={palette.success} style={styles.completedText}>
                  Concluída
                </AppText>
              </View>
            ) : (
              <View style={styles.xpBadge}>
                <Sparkles size={12} color={palette.accent} />
                <AppText variant="caption" color={palette.accent} style={styles.completedText}>
                  +50 XP
                </AppText>
              </View>
            )}
          </View>

          <View style={styles.videoBlock}>
            {requiresVideo ? (
              videoQuery.isLoading ? (
                <Skeleton width="100%" height={200} radius={radii.md} />
              ) : video?.url ? (
                <>
                  {videoError ? (
                    <>
                      <Alert>
                        A sessão do vídeo expirou ou a conexão falhou. Tente renovar.
                      </Alert>
                      <Button
                        label="Tentar novamente"
                        variant="secondary"
                        size="sm"
                        onPress={() => {
                          setVideoError(false);
                          videoRetry.current = 0;
                          void videoQuery.refetch();
                        }}
                        fullWidth
                      />
                    </>
                  ) : (
                    <LessonVideo
                      key={video.url}
                      url={video.url}
                      initialPositionSec={
                        status?.videoPositionSeconds && status.videoPositionSeconds > 1
                          ? status.videoPositionSeconds
                          : videoPosition.current
                      }
                      onProgress={(seconds, duration) => {
                        videoPosition.current = seconds;
                        videoDuration.current = duration;
                      }}
                      onEnded={(position, duration) => {
                        setVideoWatchedLocal(true);
                        if (status && !advancedProgress) return;
                        const payload = {
                          position,
                          duration: duration || video.durationSeconds || 0,
                        };
                        setPendingVideo(payload);
                        videoProgressMutation.mutate(payload);
                      }}
                      onError={() => {
                        if (videoRetry.current >= 2) {
                          setVideoError(true);
                          return;
                        }
                        videoRetry.current += 1;
                        void videoQuery.refetch().then((result) => {
                          if (result.isError) setVideoError(true);
                        });
                      }}
                    />
                  )}
                </>
              ) : (
                <VideoUnavailable />
              )
            ) : (
              <Card>
                <AppText variant="small" color={palette.textSecondary}>
                  Esta é uma aula de leitura e prática. Leia o conteúdo e conclua o quiz para
                  registrar a aula e o XP. Não há vídeo obrigatório.
                </AppText>
              </Card>
            )}
          </View>

          {lesson.objectives.length > 0 ? (
            <Card style={styles.objectives}>
              <AppText variant="caption" color={palette.accent} style={styles.sectionEyebrow}>
                OBJETIVOS
              </AppText>
              {lesson.objectives.map((objective) => (
                <View key={objective} style={styles.objectiveRow}>
                  <View style={styles.bullet} />
                  <AppText variant="small" color={palette.textSecondary} style={styles.objectiveText}>
                    {objective}
                  </AppText>
                </View>
              ))}
            </Card>
          ) : null}

          {lesson.contentMd ? (
            <View style={styles.markdown}>
              <MarkdownLite content={lesson.contentMd} />
            </View>
          ) : (
            <View style={styles.emptyContent}>
              <AppText variant="small" color={palette.textMuted} align="center">
                O conteúdo escrito desta aula está em preparação.
              </AppText>
            </View>
          )}

          {lesson.resources.length > 0 ? (
            <Card style={styles.resources}>
              <AppText variant="caption" color={palette.textMuted} style={styles.sectionEyebrow}>
                FONTES E MATERIAIS
              </AppText>
              {lesson.resources.map((resource) => (
                <Pressable
                  key={resource.id}
                  accessibilityRole="link"
                  onPress={() => void Linking.openURL(resource.url)}
                  style={styles.resourceRow}
                >
                  <AppText variant="small" color={palette.text} style={styles.resourceTitle}>
                    {resource.title}
                  </AppText>
                  <AppText variant="caption" color={palette.textMuted}>
                    {resource.institution ?? "Fonte"}
                    {resource.reviewedAt ? ` · revisado em ${resource.reviewedAt}` : ""}
                  </AppText>
                </Pressable>
              ))}
            </Card>
          ) : null}

          <PracticeExercises
            lessonId={lesson.id}
            lessonSlug={lesson.slug}
            exercises={lesson.exercises}
            completedExerciseIds={status?.completedExerciseIds ?? []}
            onCompleted={() => {
              void queryClient.invalidateQueries({ queryKey: ["progress", "lesson", lesson.id] });
              void queryClient.invalidateQueries({ queryKey: ["progress"] });
              void queryClient.invalidateQueries({ queryKey: ["learning"] });
            }}
          />

          <Disclaimer />
        </View>
      </ScrollView>

      <View style={styles.footer}>
        {justCompleted ? (
          <Alert tone="success">
            {justCompleted.alreadyCompleted
              ? "Esta aula já estava concluída."
              : `Aula concluída · +${justCompleted.xpAwarded} XP`}
          </Alert>
        ) : null}

        {completeMutation.isError ? (
          <Alert>
            {completeMutation.error instanceof ApiError
              ? completeMutation.error.message
              : "Não foi possível concluir a aula. Tente novamente."}
          </Alert>
        ) : null}

        <Button
          label={quizLabel}
          onPress={() =>
            router.push({ pathname: "/quiz/[slug]", params: { slug } })
          }
          disabled={!quizUnlocked}
          fullWidth
          rightIcon={<ArrowRight size={15} color={palette.black} />}
        />
        {fichas != null ? (
          <AppText variant="caption" color={palette.textMuted} align="center">
            {fichas} de {status?.fichasMax ?? fichas} fichas de quiz disponíveis
          </AppText>
        ) : null}

        {videoProgressMutation.isError && pendingVideo && advancedProgress ? (
          <>
            <AppText variant="caption" color={palette.danger} align="center">
              O vídeo terminou, mas o servidor não registrou o progresso.
            </AppText>
            <Button
              label="Registrar vídeo assistido"
              variant="secondary"
              onPress={() => videoProgressMutation.mutate(pendingVideo)}
              loading={videoProgressMutation.isPending}
              fullWidth
            />
          </>
        ) : null}

        {completed ? (
          <>
            {hasNext ? (
              <>
                <AppText variant="caption" color={palette.textMuted} numberOfLines={1}>
                  Próxima · {nextLesson?.title}
                </AppText>
                <Button
                  label="Próxima aula"
                  variant="secondary"
                  onPress={() =>
                    router.replace({
                      pathname: "/aula/[slug]",
                      params: { slug: nextLesson?.slug ?? "" },
                    })
                  }
                  fullWidth
                />
              </>
            ) : (
              <Button label="Voltar ao mapa" variant="ghost" onPress={close} fullWidth />
            )}
          </>
        ) : showCompleteButton ? (
          <>
            <AppText variant="small" color={palette.textMuted} style={styles.footerHint}>
              {advancedProgress
                ? "Quiz aprovado. Registre a conclusão para liberar a próxima aula."
                : videoWatched
                  ? "Vídeo concluído. Registre a aula para ganhar XP."
                  : "Assista ao vídeo até o fim para liberar a conclusão da aula."}
            </AppText>
            <Button
              label={
                advancedProgress
                  ? "Registrar conclusão"
                  : videoWatched
                    ? "Concluir aula"
                    : "Vídeo obrigatório"
              }
              onPress={() => completeMutation.mutate()}
              loading={completeMutation.isPending}
              disabled={!videoWatched}
              fullWidth
            />
          </>
        ) : (
          <AppText variant="small" color={palette.textMuted} style={styles.footerHint}>
            {noFichas
              ? "Você está sem fichas. Revise a aula; novas tentativas exigem saldo no servidor."
              : videoWatched
                ? "O quiz conclui a aula e libera o próximo passo."
                : "Assista ao vídeo até o fim para liberar o quiz e a conclusão da aula."}
          </AppText>
        )}
      </View>
    </SafeAreaView>
  );
}

function LessonHeader({ progress, onClose }: { progress: number; onClose: () => void }) {
  return (
    <View style={styles.header}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Fechar aula"
        onPress={onClose}
        hitSlop={8}
        style={({ pressed }) => [styles.close, pressed && styles.closePressed]}
      >
        <X size={18} color={palette.text} />
      </Pressable>

      <View style={styles.headerProgress}>
        <View style={styles.headerProgressLabels}>
          <AppText variant="caption" color={palette.textMuted} style={styles.headerLabel}>
            Missão em andamento
          </AppText>
          <AppText variant="caption" color={palette.textSecondary} style={styles.headerPercent}>
            {Math.round(progress)}%
          </AppText>
        </View>
        <ProgressBar value={progress} accessibilityLabel="Progresso da jornada" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: palette.background,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xs,
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: palette.border,
  },
  close: {
    width: 38,
    height: 38,
    borderRadius: radii.md,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.surfaceMuted,
  },
  closePressed: {
    opacity: 0.7,
  },
  headerProgress: {
    flex: 1,
  },
  headerProgressLabels: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 5,
  },
  headerLabel: {
    fontSize: 10,
    letterSpacing: 0.9,
  },
  headerPercent: {
    fontSize: 10,
  },
  scroll: {
    flexGrow: 1,
    paddingBottom: spacing.xl,
  },
  content: {
    width: "100%",
    maxWidth: 620,
    alignSelf: "center",
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
  },
  eyebrow: {
    letterSpacing: 1.1,
  },
  title: {
    marginTop: spacing.xs,
    fontSize: 27,
    lineHeight: 33,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  meta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    maxWidth: "60%",
  },
  metaText: {
    fontSize: 10,
    letterSpacing: 0.5,
  },
  completedBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: "rgba(52,211,153,0.28)",
    backgroundColor: palette.successWash,
    paddingHorizontal: spacing.xs,
    paddingVertical: 3,
  },
  xpBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: palette.accentBorder,
    backgroundColor: palette.accentWash,
    paddingHorizontal: spacing.xs,
    paddingVertical: 3,
  },
  completedText: {
    fontSize: 10,
    letterSpacing: 0.7,
  },
  videoBlock: {
    marginTop: spacing.lg,
  },
  objectives: {
    marginTop: spacing.lg,
    gap: spacing.xs,
  },
  sectionEyebrow: {
    fontSize: 9,
    letterSpacing: 1,
  },
  objectiveRow: {
    flexDirection: "row",
    gap: spacing.xs,
    alignItems: "flex-start",
  },
  bullet: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: palette.accent,
    marginTop: 7,
  },
  objectiveText: {
    flex: 1,
    lineHeight: 18,
  },
  resources: {
    marginTop: spacing.lg,
    gap: spacing.xs,
  },
  resourceRow: {
    paddingVertical: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: palette.border,
  },
  resourceTitle: {
    textDecorationLine: "underline",
  },
  markdown: {
    marginTop: spacing.xl,
  },
  emptyContent: {
    marginTop: spacing.xl,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.surface,
    padding: spacing.lg,
  },
  footerHint: {
    fontSize: 11,
  },
  footer: {
    borderTopWidth: 1,
    borderTopColor: palette.border,
    backgroundColor: "rgba(9,9,9,0.96)",
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm,
    gap: spacing.xs,
  },
  loadingContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    gap: spacing.xs,
  },
  errorWrap: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
  },
});
