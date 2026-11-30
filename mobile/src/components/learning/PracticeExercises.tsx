import { useState } from "react";
import { Pressable, StyleSheet, TextInput, View } from "react-native";
import { useRouter } from "expo-router";
import { CheckCircle2, FlaskConical, ListChecks } from "lucide-react-native";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { api, ApiError } from "@/services/api/client";
import { palette, radii, spacing } from "@/theme";
import type { LessonExercise, PracticeCompleteResult } from "@/types/api";

type Question = {
  id: string;
  label: string;
  placeholder?: string;
};

function questions(exercise: LessonExercise): Question[] {
  const raw = exercise.config?.questions;
  if (!Array.isArray(raw)) return [];
  return raw.map((item, index) => {
    const value = (item ?? {}) as Record<string, unknown>;
    return {
      id: String(value.id ?? `q${index + 1}`),
      label: String(value.label ?? `Pergunta ${index + 1}`),
      placeholder: value.placeholder ? String(value.placeholder) : undefined,
    };
  });
}

function labRoute(kind: LessonExercise["kind"], config: Record<string, unknown>): "/labs/orcamento" | "/labs/reserva" | "/simulador" | "/renda-fixa" | "/paper" | null {
  const target = typeof config?.target === "string" ? config.target : null;
  if (target === "simulador") return "/simulador";
  if (target === "renda-fixa") return "/renda-fixa";
  if (target === "paper") return "/paper";
  if (kind === "BUDGET_LAB") return "/labs/orcamento";
  if (kind === "RESERVE_LAB") return "/labs/reserva";
  if (kind === "FIXED_INCOME_LAB") return "/renda-fixa";
  if (kind === "PAPER_TRADING_LAB") return "/paper";
  return null;
}

export function PracticeExercises({
  lessonId,
  lessonSlug,
  exercises,
  completedExerciseIds,
  onCompleted,
}: {
  lessonId: string;
  lessonSlug: string;
  exercises: LessonExercise[];
  completedExerciseIds: string[];
  onCompleted: () => void;
}) {
  if (exercises.length === 0) return null;
  return (
    <View style={styles.section}>
      <View>
        <AppText variant="caption" color={palette.accent} style={styles.eyebrow}>
          PRÁTICA
        </AppText>
        <AppText variant="h2" style={styles.title}>
          Aplique o que aprendeu
        </AppText>
        <AppText variant="small" color={palette.textMuted} style={styles.description}>
          A conclusão é registrada no histórico. Abrir a tela não concede XP.
        </AppText>
      </View>
      {exercises.map((exercise) => (
        <PracticeExercise
          key={exercise.id}
          lessonId={lessonId}
          lessonSlug={lessonSlug}
          exercise={exercise}
          completed={completedExerciseIds.includes(exercise.id)}
          onCompleted={onCompleted}
        />
      ))}
    </View>
  );
}

function PracticeExercise({
  lessonId,
  lessonSlug,
  exercise,
  completed,
  onCompleted,
}: {
  lessonId: string;
  lessonSlug: string;
  exercise: LessonExercise;
  completed: boolean;
  onCompleted: () => void;
}) {
  const router = useRouter();
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(completed);
  const [xp, setXp] = useState(0);
  const list = questions(exercise);
  const route = labRoute(exercise.kind, exercise.config);
  const canSubmit = list.length > 0 && list.every((item) => (answers[item.id] ?? "").trim());

  async function complete() {
    if (!canSubmit || busy || done) return;
    setBusy(true);
    setError(null);
    try {
      const result = await api.post<PracticeCompleteResult>(
        `/api/v1/learning/lessons/${lessonId}/exercises/${exercise.slug}/complete`,
        { result: "COMPLETED" },
      );
      setDone(true);
      setXp(result.xpAwarded);
      onCompleted();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Não foi possível concluir a atividade.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <View style={styles.header}>
        <View style={styles.icon}>
          {route ? (
            <FlaskConical size={16} color={palette.accent} />
          ) : (
            <ListChecks size={16} color={palette.accent} />
          )}
        </View>
        <View style={styles.headerText}>
          <AppText variant="title">{exercise.title}</AppText>
          {done ? (
            <View style={styles.doneRow}>
              <CheckCircle2 size={12} color={palette.success} />
              <AppText variant="caption" color={palette.success}>
                concluída{xp > 0 ? ` · +${xp} XP` : ""}
              </AppText>
            </View>
          ) : null}
        </View>
      </View>
      {exercise.description ? (
        <AppText variant="small" color={palette.textMuted} style={styles.description}>
          {exercise.description}
        </AppText>
      ) : null}

      {route ? (
        <Button
          label="Abrir laboratório"
          variant="secondary"
          size="sm"
          onPress={() =>
            router.push({
              pathname: route,
              params: { lesson: lessonSlug, exercise: exercise.slug },
            } as never)
          }
          style={styles.action}
        />
      ) : done ? null : (
        <View style={styles.form}>
          {list.map((item) => (
            <View key={item.id} style={styles.field}>
              <AppText variant="caption" color={palette.textMuted}>
                {item.label}
              </AppText>
              <TextInput
                value={answers[item.id] ?? ""}
                onChangeText={(value) =>
                  setAnswers((current) => ({ ...current, [item.id]: value }))
                }
                placeholder={item.placeholder}
                placeholderTextColor={palette.textMuted}
                multiline
                style={styles.input}
              />
            </View>
          ))}
          {error ? (
            <AppText variant="caption" color={palette.danger}>
              {error}
            </AppText>
          ) : null}
          <Button
            label="Concluir atividade"
            size="sm"
            onPress={() => void complete()}
            loading={busy}
            disabled={!canSubmit}
          />
        </View>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  section: {
    marginTop: spacing.xl,
    gap: spacing.sm,
  },
  eyebrow: {
    letterSpacing: 1,
    fontSize: 10,
  },
  title: {
    marginTop: 3,
  },
  description: {
    marginTop: 3,
    lineHeight: 18,
  },
  header: {
    flexDirection: "row",
    gap: spacing.sm,
    alignItems: "flex-start",
  },
  headerText: {
    flex: 1,
  },
  icon: {
    width: 34,
    height: 34,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: palette.accentBorder,
    backgroundColor: palette.accentWash,
    alignItems: "center",
    justifyContent: "center",
  },
  doneRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 3,
  },
  action: {
    marginTop: spacing.sm,
    alignSelf: "flex-start",
  },
  form: {
    marginTop: spacing.sm,
    gap: spacing.xs,
  },
  field: {
    gap: 4,
  },
  input: {
    minHeight: 48,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.surfaceMuted,
    color: palette.text,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    textAlignVertical: "top",
    fontSize: 12,
  },
});
