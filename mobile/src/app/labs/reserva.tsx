import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { CheckCircle2, Target } from "lucide-react-native";
import { AppText } from "@/components/ui/AppText";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Screen } from "@/components/ui/Screen";
import { StackHeader } from "@/components/ui/StackHeader";
import { TextField } from "@/components/ui/TextField";
import { api, ApiError } from "@/services/api/client";
import { palette, radii, spacing } from "@/theme";
import type { LessonDetail, PracticeCompleteResult, ReserveResult } from "@/types/api";

export default function ReserveLabScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ lesson?: string; exercise?: string }>();
  const lessonSlug = Array.isArray(params.lesson) ? params.lesson[0] : params.lesson;
  const exercise = Array.isArray(params.exercise) ? params.exercise[0] : params.exercise;

  const [expenses, setExpenses] = useState("2000");
  const [months, setMonths] = useState("6");
  const [current, setCurrent] = useState("0");
  const [lessonId, setLessonId] = useState<string | null>(null);
  const [result, setResult] = useState<ReserveResult | null>(null);
  const [goalCreated, setGoalCreated] = useState(false);
  const [completion, setCompletion] = useState<PracticeCompleteResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!lessonSlug) return;
    void api
      .get<LessonDetail>(`/api/v1/content/lessons/${lessonSlug}`)
      .then((lesson) => setLessonId(lesson.id))
      .catch(() => setLessonId(null));
  }, [lessonSlug]);

  async function evaluate() {
    setBusy(true);
    setError(null);
    try {
      setResult(
        await api.post<ReserveResult>("/api/v1/labs/reserve/evaluate", {
          monthlyExpenses: Number(expenses.replace(",", ".")) || 0,
          months: Number(months) || 1,
          currentReserve: Number(current.replace(",", ".")) || 0,
        }),
      );
      setGoalCreated(false);
      setCompletion(null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Não foi possível calcular.");
    } finally {
      setBusy(false);
    }
  }

  async function createGoal() {
    if (!result) return;
    setBusy(true);
    setError(null);
    try {
      await api.post("/api/v1/goals", {
        title: "Reserva de emergência",
        category: "EMERGENCY",
        targetAmount: result.target,
        initialAmount: result.currentReserve,
        priority: "HIGH",
        notes: `Criada no laboratório: ${result.months} meses de despesas.`,
      });
      setGoalCreated(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Não foi possível criar a meta.");
    } finally {
      setBusy(false);
    }
  }

  async function complete() {
    if (!lessonId || !exercise || !result) return;
    setBusy(true);
    setError(null);
    try {
      setCompletion(
        await api.post<PracticeCompleteResult>(
          `/api/v1/learning/lessons/${lessonId}/exercises/${exercise}/complete`,
          { result: "COMPLETED" },
        ),
      );
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Não foi possível registrar a atividade.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <StackHeader title="Reserva de emergência" eyebrow="Laboratório prático" />
      <Card>
        <AppText variant="small" color={palette.textSecondary}>
          Informe despesas aproximadas. O resultado é uma referência educativa e não movimenta
          dinheiro.
        </AppText>
        <TextField
          label="Despesas essenciais por mês"
          value={expenses}
          onChangeText={setExpenses}
          keyboardType="decimal-pad"
          containerStyle={styles.field}
        />
        <View style={styles.row}>
          <TextField
            label="Meses"
            value={months}
            onChangeText={setMonths}
            keyboardType="number-pad"
            containerStyle={styles.flex}
          />
          <TextField
            label="Reserva atual"
            value={current}
            onChangeText={setCurrent}
            keyboardType="decimal-pad"
            containerStyle={styles.flex}
          />
        </View>
        {error ? <Alert>{error}</Alert> : null}
        <Button
          label="Calcular reserva"
          onPress={() => void evaluate()}
          loading={busy}
          fullWidth
          style={styles.action}
        />
      </Card>

      {result ? (
        <Card style={styles.result}>
          <AppText variant="caption" color={palette.textMuted}>
            OBJETIVO DE REFERÊNCIA
          </AppText>
          <AppText variant="h1" style={styles.resultTitle}>
            R$ {result.target.toFixed(2)}
          </AppText>
          <AppText variant="small" color={palette.textSecondary}>
            R$ {result.monthlyExpenses.toFixed(2)} × {result.months} meses · faltam R${" "}
            {result.gap.toFixed(2)}
          </AppText>
          <View style={styles.bar}>
            <View style={[styles.barFill, { width: `${Math.min(100, result.progressPercent)}%` }]} />
          </View>
          <Button
            label={goalCreated ? "Meta criada" : "Criar meta de reserva"}
            variant="secondary"
            onPress={() => void createGoal()}
            disabled={goalCreated || busy}
            leftIcon={
              goalCreated ? (
                <CheckCircle2 size={14} color={palette.success} />
              ) : (
                <Target size={14} color={palette.text} />
              )
            }
          />
          {lessonId && exercise ? (
            completion ? (
              <View style={styles.done}>
                <CheckCircle2 size={15} color={palette.success} />
                <AppText variant="caption" color={palette.success}>
                  Atividade registrada{completion.xpAwarded > 0 ? ` · +${completion.xpAwarded} XP` : ""}
                </AppText>
              </View>
            ) : (
              <Button
                label="Concluir atividade"
                onPress={() => void complete()}
                loading={busy}
                fullWidth
              />
            )
          ) : null}
          <AppText variant="caption" color={palette.textMuted} style={styles.disclaimer}>
            {result.disclaimer}
          </AppText>
        </Card>
      ) : null}
      <Button label="Voltar" variant="ghost" onPress={() => router.back()} fullWidth />
    </Screen>
  );
}

const styles = StyleSheet.create({
  field: { marginTop: spacing.md },
  row: { flexDirection: "row", gap: spacing.sm },
  flex: { flex: 1 },
  action: { marginTop: spacing.sm },
  result: { marginTop: spacing.md, gap: spacing.xs },
  resultTitle: { marginTop: 2 },
  bar: {
    height: 8,
    borderRadius: 4,
    backgroundColor: palette.surfaceMuted,
    overflow: "hidden",
    marginVertical: spacing.xs,
  },
  barFill: { height: 8, backgroundColor: palette.accent },
  done: { flexDirection: "row", gap: 5, alignItems: "center", marginTop: spacing.xs },
  disclaimer: { marginTop: spacing.xs, lineHeight: 15 },
});
