import { useMemo, useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  RefreshCw,
  Sparkles,
  Ticket,
  Trophy,
  X as CloseIcon,
  XCircle,
} from "lucide-react-native";
import { GlowBackdrop } from "@/components/brand/GlowBackdrop";
import { Alert } from "@/components/ui/Alert";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ErrorState } from "@/components/ui/ErrorState";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { Skeleton } from "@/components/ui/Skeleton";
import { useLessonDetail, useLessonStatus, useQuiz } from "@/features/learning/queries";
import { canRetryQuiz, canStartQuiz } from "@/features/learning/quiz-gate";
import { api, ApiError } from "@/services/api/client";
import { palette, radii, spacing } from "@/theme";
import type { Quiz, QuizResult } from "@/types/api";

export default function QuizScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const params = useLocalSearchParams<{ slug?: string | string[] }>();
  const slug = Array.isArray(params.slug) ? (params.slug[0] ?? "") : (params.slug ?? "");

  const lessonQuery = useLessonDetail(slug);
  const lesson = lessonQuery.data;
  const statusQuery = useLessonStatus(lesson?.id);
  const quizQuery = useQuiz(lesson?.id);
  const quiz = quizQuery.data;
  const status = statusQuery.data;

  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [result, setResult] = useState<QuizResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [noFichas, setNoFichas] = useState(false);

  const question = quiz?.questions[current];
  const selected = question ? answers[question.id] : undefined;
  const answeredCount = Object.keys(answers).length;
  const total = quiz?.questions.length ?? 0;
  const progress = result ? 100 : total > 0 ? ((current + 1) / total) * 100 : 0;

  const submitMutation = useMutation({
    mutationFn: async (payload: { questionId: string; selectedIndex: number }[]) => {
      if (!lesson) throw new ApiError(404, "LESSON_MISSING", "Aula não encontrada.");
      return api.post<QuizResult>(`/api/v1/progress/lessons/${lesson.id}/quiz`, {
        answers: payload,
      });
    },
    onSuccess: (data) => {
      setResult(data);
      setNoFichas(false);
      setError(null);
      void queryClient.invalidateQueries({ queryKey: ["progress"] });
      void queryClient.invalidateQueries({ queryKey: ["gamification"] });
      void queryClient.invalidateQueries({ queryKey: ["progress", "lesson", lesson?.id] });
    },
    onError: (err) => {
      if (err instanceof ApiError && err.code === "NO_FICHAS") {
        setNoFichas(true);
        setError(null);
        return;
      }
      setError(
        err instanceof ApiError ? err.message : "Não foi possível enviar o quiz.",
      );
    },
  });

  const optionStats = useMemo(() => {
    if (!quiz || !result) return new Map<string, QuizResult["results"][number]>();
    return new Map(result.results.map((item) => [item.questionId, item]));
  }, [quiz, result]);

  const close = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/(tabs)/aprender");
  };

  function goNext() {
    if (!quiz || !question) return;
    if (selected === undefined) {
      setError("Escolha uma alternativa para continuar.");
      return;
    }
    setError(null);
    if (current < quiz.questions.length - 1) {
      setCurrent((value) => value + 1);
    } else {
      submit();
    }
  }

  function submit() {
    if (!quiz || submitMutation.isPending) return;
    if (Object.keys(answers).length !== quiz.questions.length) {
      setError("Responda todas as questões antes de enviar.");
      return;
    }
    submitMutation.mutate(
      quiz.questions.map((item) => ({
        questionId: item.id,
        selectedIndex: answers[item.id] ?? 0,
      })),
    );
  }

  function retry() {
    setResult(null);
    setAnswers({});
    setCurrent(0);
    setError(null);
    setNoFichas(false);
  }

  if (lessonQuery.isLoading && !lesson) {
    return (
      <SafeAreaView edges={["top", "bottom"]} style={styles.safe}>
        <GlowBackdrop />
        <QuizHeader progress={0} label="Carregando verificação" onClose={close} />
        <View style={styles.loading}>
          <Skeleton width="80%" height={28} />
          <Skeleton width="100%" height={64} radius={radii.md} />
          <Skeleton width="100%" height={64} radius={radii.md} />
          <Skeleton width="100%" height={64} radius={radii.md} />
        </View>
      </SafeAreaView>
    );
  }

  if (lessonQuery.isError || !lesson) {
    return (
      <SafeAreaView edges={["top", "bottom"]} style={styles.safe}>
        <GlowBackdrop />
        <QuizHeader progress={0} label="Verificação" onClose={close} />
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

  const fichas = status?.fichas ?? result?.fichas ?? null;
  const fichasMax = status?.fichasMax ?? result?.fichasMax ?? null;
  const retryAllowed = result
    ? canRetryQuiz({ passed: result.passed, fichas: result.fichas })
    : false;
  const videoBlocked = status?.requiresVideo !== false && status?.videoWatched === false && !status.completed;
  const quizBlocked = noFichas || (!!status && !canStartQuiz(status));

  if (statusQuery.isLoading && !status) {
    return (
      <SafeAreaView edges={["top", "bottom"]} style={styles.safe}>
        <GlowBackdrop />
        <QuizHeader progress={0} label="Verificando liberação" onClose={close} />
        <View style={styles.loading}>
          <Skeleton width="70%" height={28} />
          <Skeleton width="100%" height={64} radius={radii.md} />
          <Skeleton width="100%" height={64} radius={radii.md} />
        </View>
      </SafeAreaView>
    );
  }

  if (quizBlocked) {
    return (
      <SafeAreaView edges={["top", "bottom"]} style={styles.safe}>
        <GlowBackdrop />
        <QuizHeader progress={0} label="Verificação de conhecimento" onClose={close} />
        <View style={styles.blocked}>
          <Card>
            <View style={styles.blockedIcon}>
              {videoBlocked ? (
                <CheckCircle2 size={24} color={palette.accent} />
              ) : (
                <Ticket size={24} color={palette.accent} />
              )}
            </View>
            <AppText variant="h1" align="center">
              {videoBlocked
                ? "Assista ao vídeo primeiro."
                : status?.completed
                  ? "Revisão liberada; nova tentativa bloqueada."
                  : "Você está sem fichas."}
            </AppText>
            <AppText
              variant="small"
              color={palette.textSecondary}
              align="center"
              style={styles.blockedText}
            >
              {videoBlocked
                ? "O quiz libera quando o vídeo da aula chega ao fim. Não existe atalho para concluir a aula antes disso."
                : `${status?.completed ? "Sua aula está concluída e continua disponível para revisão. " : "Cada tentativa reprovada consome 1 ficha. "}O saldo atual é ${fichas ?? 0}${fichasMax != null ? ` de ${fichasMax}` : ""}. Fichas não regeneram sozinhas.`}
            </AppText>
            <Button
              label="Voltar para a aula"
              onPress={() =>
                router.replace({ pathname: "/aula/[slug]", params: { slug } })
              }
              fullWidth
              rightIcon={<ArrowRight size={15} color={palette.black} />}
              style={styles.blockedButton}
            />
            <Button
              label="Voltar ao mapa"
              variant="ghost"
              onPress={() => router.replace("/(tabs)/aprender")}
              fullWidth
            />
          </Card>
        </View>
      </SafeAreaView>
    );
  }

  if (quizQuery.isError && !quiz) {
    const notFound =
      quizQuery.error instanceof ApiError && quizQuery.error.status === 404;

    return (
      <SafeAreaView edges={["top", "bottom"]} style={styles.safe}>
        <GlowBackdrop />
        <QuizHeader progress={0} label="Verificação de conhecimento" onClose={close} />
        <View style={styles.blocked}>
          {notFound ? (
            <Card>
              <View style={styles.blockedIcon}>
                <Sparkles size={24} color={palette.accent} />
              </View>
              <AppText variant="h1" align="center">
                Quiz em preparação.
              </AppText>
              <AppText
                variant="small"
                color={palette.textSecondary}
                align="center"
                style={styles.blockedText}
              >
                Esta aula ainda não tem perguntas publicadas. Continue pelo mapa de aprendizado.
              </AppText>
              <Button
                label="Voltar para a aula"
                variant="secondary"
                onPress={() =>
                  router.replace({ pathname: "/aula/[slug]", params: { slug } })
                }
                fullWidth
                style={styles.blockedButton}
              />
            </Card>
          ) : (
            <ErrorState
              title="Quiz indisponível"
              message="Não foi possível carregar as perguntas. Tente novamente."
              onRetry={() => void quizQuery.refetch()}
            />
          )}
        </View>
      </SafeAreaView>
    );
  }

  if (!quiz || quiz.questions.length === 0 || !question) {
    return (
      <SafeAreaView edges={["top", "bottom"]} style={styles.safe}>
        <GlowBackdrop />
        <QuizHeader progress={0} label="Verificação de conhecimento" onClose={close} />
        <View style={styles.blocked}>
          <Card>
            <View style={styles.blockedIcon}>
              <Sparkles size={24} color={palette.accent} />
            </View>
            <AppText variant="h1" align="center">
              Quiz em preparação.
            </AppText>
            <AppText
              variant="small"
              color={palette.textSecondary}
              align="center"
              style={styles.blockedText}
            >
              Esta aula ainda não tem perguntas publicadas.
            </AppText>
            <Button
              label="Voltar para a aula"
              variant="secondary"
              onPress={() =>
                router.replace({ pathname: "/aula/[slug]", params: { slug } })
              }
              fullWidth
              style={styles.blockedButton}
            />
          </Card>
        </View>
      </SafeAreaView>
    );
  }

  if (result) {
    return (
      <SafeAreaView edges={["top", "bottom"]} style={styles.safe}>
        <GlowBackdrop />
        <QuizHeader
          progress={100}
          label={result.passed ? "Resultado · aprovado" : "Resultado · tente novamente"}
          onClose={close}
        />
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
          <View style={styles.content}>
            <Card style={styles.resultCard}>
              <View style={[styles.resultIcon, result.passed && styles.resultIconPassed]}>
                {result.passed ? (
                  <Trophy size={28} color={palette.black} />
                ) : (
                  <RefreshCw size={26} color={palette.textSecondary} />
                )}
              </View>
              <AppText variant="caption" color={palette.textMuted} style={styles.resultEyebrow}>
                Resultado
              </AppText>
              <AppText variant="display" align="center" style={styles.resultTitle}>
                {result.passed ? "Você entendeu." : "Quase lá."}
              </AppText>
              <AppText variant="small" color={palette.textSecondary} align="center">
                {result.score} de {result.maxScore} · {result.percent}% de acerto
              </AppText>
              {result.passed && result.lessonCompleted ? (
                <View style={styles.lessonDone}>
                  <CheckCircle2 size={13} color={palette.success} />
                  <AppText variant="caption" color={palette.success}>
                    Aula concluída
                  </AppText>
                </View>
              ) : null}
              {result.passed && result.lessonCompleted === false ? (
                <AppText variant="caption" color={palette.textMuted} align="center">
                  {result.videoWatched
                    ? "Quiz aprovado. A conclusão será registrada pelo servidor."
                    : "Falta assistir ao vídeo até o fim para concluir a aula."}
                </AppText>
              ) : null}
              {result.fichas != null ? (
                <AppText variant="caption" color={palette.textMuted} align="center">
                  {result.fichas} de {result.fichasMax ?? result.fichas} fichas restantes
                </AppText>
              ) : null}
              {result.xpAwarded > 0 ? (
                <View style={styles.xpResult}>
                  <Sparkles size={14} color={palette.accent} />
                  <AppText variant="title" color={palette.accent}>
                    +{result.xpAwarded} XP
                  </AppText>
                </View>
              ) : (
                <AppText variant="caption" color={palette.textMuted} style={styles.xpResult}>
                  XP do quiz já concedido anteriormente
                </AppText>
              )}
            </Card>

            <View style={styles.reviewHeader}>
              <AppText variant="h2">Revisão</AppText>
              <AppText variant="caption" color={palette.textMuted}>
                {result.passed ? "Bom domínio" : "Revise os pontos abaixo"}
              </AppText>
            </View>

            <View style={styles.reviewList}>
              {quiz.questions.map((item, index) => {
                const itemResult = optionStats.get(item.id);
                const correct = itemResult?.correct ?? false;
                return (
                  <View key={item.id} style={styles.reviewItem}>
                    <View style={[styles.reviewIcon, correct ? styles.reviewCorrect : styles.reviewWrong]}>
                      {correct ? (
                        <Check size={14} color={palette.black} strokeWidth={3} />
                      ) : (
                        <XCircle size={14} color={palette.danger} />
                      )}
                    </View>
                    <View style={styles.reviewText}>
                      <AppText variant="small" style={styles.reviewQuestion}>
                        {index + 1}. {item.question}
                      </AppText>
                      {!correct && itemResult ? (
                        <AppText variant="small" color={palette.success} style={styles.reviewAnswer}>
                          Correta: {item.options[itemResult.correctIndex]}
                        </AppText>
                      ) : null}
                      {itemResult?.explanation ? (
                        <AppText
                          variant="caption"
                          color={palette.textSecondary}
                          style={styles.reviewExplanation}
                        >
                          {itemResult.explanation}
                        </AppText>
                      ) : null}
                      {!correct && itemResult?.selectedOptionExplanation ? (
                        <AppText variant="caption" color={palette.textMuted} style={styles.reviewExplanation}>
                          Sua escolha: {itemResult.selectedOptionExplanation}
                        </AppText>
                      ) : null}
                      {!correct && itemResult?.correctOptionExplanation ? (
                        <AppText variant="caption" color={palette.success} style={styles.reviewExplanation}>
                          Correta: {itemResult.correctOptionExplanation}
                        </AppText>
                      ) : null}
                    </View>
                  </View>
                );
              })}
            </View>

            <View style={styles.resultActions}>
              {retryAllowed ? (
                <Button
                  label="Tentar novamente"
                  variant="secondary"
                  onPress={retry}
                  leftIcon={<RefreshCw size={15} color={palette.text} />}
                  fullWidth
                />
              ) : !result.passed ? (
                <AppText variant="caption" color={palette.textMuted} align="center">
                  Você usou a última ficha nesta tentativa. Revise a aula; novas
                  tentativas exigem saldo no servidor.
                </AppText>
              ) : null}
              <Button
                label="Voltar para a aula"
                onPress={() =>
                  router.replace({ pathname: "/aula/[slug]", params: { slug } })
                }
                fullWidth
                rightIcon={<ArrowRight size={15} color={palette.black} />}
              />
              <Button
                label="Voltar ao mapa"
                variant="ghost"
                onPress={() => router.replace("/(tabs)/aprender")}
                fullWidth
              />
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={["top", "bottom"]} style={styles.safe}>
      <GlowBackdrop />
      <QuizHeader
        progress={progress}
        label={`Questão ${current + 1} de ${total}`}
        onClose={close}
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.scroll}
      >
        <View style={styles.content}>
          <AppText variant="caption" color={palette.accent} style={styles.eyebrow}>
            Agora prove que entendeu
          </AppText>
          <AppText variant="display" style={styles.question}>
            {question.question}
          </AppText>
          <AppText variant="small" color={palette.textMuted} style={styles.answerCount}>
            {answeredCount} de {total} respondidas
          </AppText>

          {error ? (
            <View style={styles.alert}>
              <Alert>{error}</Alert>
            </View>
          ) : null}

          <View style={styles.options}>
            {question.options.map((option, index) => {
              const isSelected = selected === index;
              return (
                <Pressable
                  key={`${question.id}-${index}`}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: isSelected }}
                  accessibilityLabel={`${String.fromCharCode(65 + index)}. ${option}`}
                  onPress={() => {
                    setAnswers((currentAnswers) => ({
                      ...currentAnswers,
                      [question.id]: index,
                    }));
                    setError(null);
                  }}
                  style={({ pressed }) => [
                    styles.option,
                    isSelected && styles.optionSelected,
                    pressed && styles.optionPressed,
                  ]}
                >
                  <View style={[styles.letter, isSelected && styles.letterSelected]}>
                    <AppText
                      variant="label"
                      color={isSelected ? palette.black : palette.textMuted}
                      style={styles.letterText}
                    >
                      {String.fromCharCode(65 + index)}
                    </AppText>
                  </View>
                  <AppText
                    variant="small"
                    color={isSelected ? palette.text : palette.textSecondary}
                    style={styles.optionText}
                  >
                    {option}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Questão anterior"
          disabled={current === 0}
          onPress={() => {
            setError(null);
            setCurrent((value) => Math.max(0, value - 1));
          }}
          style={[styles.previous, current === 0 && styles.previousDisabled]}
        >
          <ArrowLeft size={18} color={palette.textSecondary} />
        </Pressable>

        <Button
          label={current === total - 1 ? "Enviar respostas" : "Próxima questão"}
          onPress={goNext}
          loading={submitMutation.isPending}
          disabled={selected === undefined}
          rightIcon={
            current === total - 1 ? (
              <Check size={16} color={palette.black} strokeWidth={3} />
            ) : (
              <ArrowRight size={15} color={palette.black} />
            )
          }
          style={styles.next}
        />
      </View>
    </SafeAreaView>
  );
}

function QuizHeader({
  progress,
  label,
  onClose,
}: {
  progress: number;
  label: string;
  onClose: () => void;
}) {
  return (
    <View style={styles.header}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Fechar quiz"
        onPress={onClose}
        hitSlop={8}
        style={({ pressed }) => [styles.close, pressed && styles.closePressed]}
      >
        <CloseIcon size={18} color={palette.text} />
      </Pressable>
      <View style={styles.headerProgress}>
        <View style={styles.headerLabels}>
          <AppText variant="caption" color={palette.textMuted} style={styles.headerLabel}>
            {label}
          </AppText>
          <AppText variant="caption" color={palette.textSecondary} style={styles.headerPercent}>
            {Math.round(progress)}%
          </AppText>
        </View>
        <ProgressBar value={progress} accessibilityLabel="Progresso do quiz" />
      </View>
      <View style={styles.xpBadge}>
        <Sparkles size={12} color={palette.accent} />
        <AppText variant="caption" color={palette.accent} style={styles.xpBadgeText}>
          +30 XP
        </AppText>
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
  headerLabels: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 5,
  },
  headerLabel: {
    fontSize: 10,
    letterSpacing: 0.8,
  },
  headerPercent: {
    fontSize: 10,
  },
  xpBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    borderWidth: 1,
    borderColor: palette.accentBorder,
    backgroundColor: palette.accentWash,
    borderRadius: radii.sm,
    paddingHorizontal: 6,
    paddingVertical: 4,
  },
  xpBadgeText: {
    fontSize: 10,
    letterSpacing: 0.5,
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
  question: {
    marginTop: spacing.xs,
    fontSize: 25,
    lineHeight: 32,
  },
  answerCount: {
    marginTop: spacing.xs,
    fontSize: 10,
  },
  alert: {
    marginTop: spacing.md,
  },
  options: {
    marginTop: spacing.lg,
    gap: spacing.sm,
  },
  option: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.surface,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    minHeight: 60,
  },
  optionSelected: {
    borderColor: "rgba(250,204,21,0.65)",
    backgroundColor: palette.accentWash,
  },
  optionPressed: {
    opacity: 0.85,
  },
  letter: {
    width: 28,
    height: 28,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.surfaceMuted,
    alignItems: "center",
    justifyContent: "center",
  },
  letterSelected: {
    borderColor: palette.accent,
    backgroundColor: palette.accent,
  },
  letterText: {
    fontSize: 10,
  },
  optionText: {
    flex: 1,
    lineHeight: 19,
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: palette.border,
    backgroundColor: "rgba(9,9,9,0.97)",
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm,
  },
  previous: {
    width: 48,
    height: 48,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.surfaceMuted,
    alignItems: "center",
    justifyContent: "center",
  },
  previousDisabled: {
    opacity: 0.35,
  },
  next: {
    flex: 1,
  },
  loading: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    gap: spacing.sm,
  },
  errorWrap: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
  },
  blocked: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: spacing.lg,
  },
  blockedIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: palette.accentWash,
    alignSelf: "center",
    marginBottom: spacing.md,
  },
  blockedText: {
    marginTop: spacing.xs,
    lineHeight: 19,
    maxWidth: 320,
    alignSelf: "center",
  },
  blockedButton: {
    marginTop: spacing.lg,
  },
  resultCard: {
    alignItems: "center",
  },
  resultIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: palette.surfaceRaised,
    marginBottom: spacing.md,
  },
  resultIconPassed: {
    backgroundColor: palette.accent,
  },
  resultEyebrow: {
    fontSize: 10,
    letterSpacing: 1,
  },
  resultTitle: {
    marginTop: spacing.xs,
    fontSize: 28,
  },
  xpResult: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: spacing.sm,
  },
  lessonDone: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: spacing.xs,
  },
  reviewHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: spacing.xl,
    marginBottom: spacing.sm,
  },
  reviewList: {
    gap: spacing.sm,
  },
  reviewItem: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.surface,
    padding: spacing.sm,
  },
  reviewIcon: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 1,
  },
  reviewCorrect: {
    backgroundColor: palette.success,
  },
  reviewWrong: {
    backgroundColor: palette.dangerWash,
  },
  reviewText: {
    flex: 1,
  },
  reviewQuestion: {
    lineHeight: 18,
  },
  reviewAnswer: {
    marginTop: 3,
    lineHeight: 17,
  },
  reviewExplanation: {
    marginTop: 4,
    lineHeight: 16,
    fontSize: 10,
  },
  resultActions: {
    gap: spacing.xs,
    marginTop: spacing.xl,
  },
});
