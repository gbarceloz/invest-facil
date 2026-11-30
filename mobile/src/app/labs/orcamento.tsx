import { useEffect, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { CheckCircle2, Plus, Trash2 } from "lucide-react-native";
import { AppText } from "@/components/ui/AppText";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Screen } from "@/components/ui/Screen";
import { StackHeader } from "@/components/ui/StackHeader";
import { TextField } from "@/components/ui/TextField";
import { api, ApiError } from "@/services/api/client";
import { palette, radii, spacing } from "@/theme";
import type { BudgetResult, LessonDetail, PracticeCompleteResult } from "@/types/api";

type Item = { category: string; kind: "FIXED" | "VARIABLE"; amount: string; essential: boolean };

const INITIAL: Item[] = [
  { category: "Moradia", kind: "FIXED", amount: "1500", essential: true },
  { category: "Alimentação", kind: "VARIABLE", amount: "600", essential: true },
  { category: "Lazer", kind: "VARIABLE", amount: "300", essential: false },
];

export default function BudgetLabScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ lesson?: string; exercise?: string }>();
  const lessonSlug = Array.isArray(params.lesson) ? params.lesson[0] : params.lesson;
  const exercise = Array.isArray(params.exercise) ? params.exercise[0] : params.exercise;

  const [income, setIncome] = useState("3000");
  const [items, setItems] = useState<Item[]>(INITIAL);
  const [lessonId, setLessonId] = useState<string | null>(null);
  const [result, setResult] = useState<BudgetResult | null>(null);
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

  function update(index: number, patch: Partial<Item>) {
    setItems((current) =>
      current.map((item, itemIndex) => (itemIndex === index ? { ...item, ...patch } : item)),
    );
  }

  async function evaluate() {
    setBusy(true);
    setError(null);
    try {
      setResult(
        await api.post<BudgetResult>("/api/v1/labs/budget/evaluate", {
          monthlyIncome: Number(income.replace(",", ".")) || 0,
          savingsGoal: 0,
          expenses: items.map((item) => ({
            category: item.category,
            kind: item.kind,
            amount: Number(item.amount.replace(",", ".")) || 0,
            essential: item.essential,
          })),
        }),
      );
      setCompletion(null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Não foi possível calcular.");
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
      <StackHeader title="Orçamento mensal" eyebrow="Laboratório prático" />
      <Card>
        <AppText variant="small" color={palette.textSecondary}>
          Use valores fictícios ou aproximados. Nada é movimentado e o histórico guarda apenas a
          conclusão da atividade.
        </AppText>
        <TextField
          label="Renda líquida mensal"
          value={income}
          onChangeText={setIncome}
          keyboardType="decimal-pad"
          containerStyle={styles.field}
        />
        {items.map((item, index) => (
          <View key={index} style={styles.item}>
            <View style={styles.itemHeader}>
              <TextField
                label={`Despesa ${index + 1}`}
                value={item.category}
                onChangeText={(value) => update(index, { category: value })}
                containerStyle={styles.flex}
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Remover ${item.category}`}
                onPress={() => setItems((current) => current.filter((_, i) => i !== index))}
                style={styles.remove}
              >
                <Trash2 size={15} color={palette.textMuted} />
              </Pressable>
            </View>
            <View style={styles.row}>
              <TextField
                label="Valor"
                value={item.amount}
                onChangeText={(value) => update(index, { amount: value })}
                keyboardType="decimal-pad"
                containerStyle={styles.flex}
              />
              <Pressable
                accessibilityRole="button"
                onPress={() =>
                  update(index, { kind: item.kind === "FIXED" ? "VARIABLE" : "FIXED" })
                }
                style={styles.type}
              >
                <AppText variant="caption" color={palette.accent}>
                  {item.kind === "FIXED" ? "Fixa" : "Variável"}
                </AppText>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={() => update(index, { essential: !item.essential })}
                style={[styles.type, item.essential && styles.essential]}
              >
                <AppText variant="caption" color={item.essential ? palette.success : palette.textMuted}>
                  {item.essential ? "Essencial" : "Não essencial"}
                </AppText>
              </Pressable>
            </View>
          </View>
        ))}
        <Button
          label="Adicionar despesa"
          variant="ghost"
          size="sm"
          onPress={() =>
            setItems((current) => [
              ...current,
              { category: "Outros", kind: "VARIABLE", amount: "0", essential: false },
            ])
          }
          leftIcon={<Plus size={14} color={palette.text} />}
        />
        {error ? <Alert>{error}</Alert> : null}
        <Button
          label="Calcular cenário"
          onPress={() => void evaluate()}
          loading={busy}
          fullWidth
          style={styles.action}
        />
      </Card>

      {result ? (
        <Card style={styles.result}>
          <AppText variant="caption" color={palette.textMuted}>
            RESULTADO
          </AppText>
          <AppText variant="h1" style={styles.resultTitle}>
            {result.surplus >= 0 ? "Sobra" : "Déficit"} de R$ {Math.abs(result.surplus).toFixed(2)}
          </AppText>
          <AppText variant="small" color={palette.textSecondary}>
            Despesas R$ {result.totalExpenses.toFixed(2)} · economia {result.savingsRatePercent}%
          </AppText>
          {result.suggestions.map((suggestion) => (
            <AppText key={suggestion} variant="small" color={palette.textMuted} style={styles.suggestion}>
              · {suggestion}
            </AppText>
          ))}
          <AppText variant="caption" color={palette.textMuted} style={styles.disclaimer}>
            {result.disclaimer}
          </AppText>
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
                style={styles.action}
              />
            )
          ) : null}
        </Card>
      ) : null}
      <Button label="Voltar" variant="ghost" onPress={() => router.back()} fullWidth />
    </Screen>
  );
}

const styles = StyleSheet.create({
  field: { marginTop: spacing.md },
  item: {
    marginTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: palette.border,
    paddingTop: spacing.sm,
    gap: spacing.xs,
  },
  itemHeader: { flexDirection: "row", alignItems: "flex-end", gap: spacing.xs },
  row: { flexDirection: "row", alignItems: "flex-end", gap: spacing.xs },
  flex: { flex: 1 },
  remove: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: palette.border,
  },
  type: {
    minHeight: 40,
    justifyContent: "center",
    paddingHorizontal: spacing.xs,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: palette.border,
  },
  essential: { borderColor: "rgba(52,211,153,0.3)" },
  action: { marginTop: spacing.sm },
  result: { marginTop: spacing.md, gap: spacing.xs },
  resultTitle: { marginTop: 2 },
  suggestion: { lineHeight: 18 },
  disclaimer: { marginTop: spacing.xs, lineHeight: 15 },
  done: { flexDirection: "row", gap: 5, alignItems: "center", marginTop: spacing.sm },
});
