import { useCallback, useEffect, useMemo, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import {
  ArrowDownRight,
  ArrowUpRight,
  CheckCircle2,
  Pause,
  Pencil,
  Play,
  Plus,
  Target,
  Trash2,
} from "lucide-react-native";
import { Alert } from "@/components/ui/Alert";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { Screen } from "@/components/ui/Screen";
import { StackHeader } from "@/components/ui/StackHeader";
import { TextField } from "@/components/ui/TextField";
import { api, ApiError } from "@/services/api/client";
import { palette, radii, spacing } from "@/theme";
import type {
  FinancialGoal,
  GoalCategory,
  GoalPriority,
  GoalSummary,
} from "@/types/api";

const categories: { value: GoalCategory; label: string }[] = [
  { value: "EMERGENCY", label: "Reserva" },
  { value: "SAVINGS", label: "Poupança" },
  { value: "PURCHASE", label: "Compra" },
  { value: "EDUCATION", label: "Estudos" },
  { value: "TRAVEL", label: "Viagem" },
  { value: "DEBT", label: "Dívidas" },
  { value: "INVESTMENT", label: "Investir" },
  { value: "CUSTOM", label: "Outro" },
];
const priorities: { value: GoalPriority; label: string }[] = [
  { value: "LOW", label: "Baixa" },
  { value: "MEDIUM", label: "Média" },
  { value: "HIGH", label: "Alta" },
];

function money(value: number): string {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);
}

function dateLabel(value: string | null): string {
  if (!value) return "sem prazo";
  return new Date(`${value}T12:00:00`).toLocaleDateString("pt-BR");
}

export default function GoalsScreen() {
  const router = useRouter();
  const [goals, setGoals] = useState<FinancialGoal[]>([]);
  const [summary, setSummary] = useState<GoalSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [entryGoal, setEntryGoal] = useState<string | null>(null);
  const [entryKind, setEntryKind] = useState<"CONTRIBUTION" | "WITHDRAWAL">("CONTRIBUTION");
  const [entryAmount, setEntryAmount] = useState("");
  const [title, setTitle] = useState("");
  const [target, setTarget] = useState("");
  const [initial, setInitial] = useState("");
  const [targetDate, setTargetDate] = useState("");
  const [category, setCategory] = useState<GoalCategory>("EMERGENCY");
  const [priority, setPriority] = useState<GoalPriority>("MEDIUM");
  const [notes, setNotes] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [list, totals] = await Promise.all([
        api.get<FinancialGoal[]>("/api/v1/goals"),
        api.get<GoalSummary>("/api/v1/goals/summary"),
      ]);
      setGoals(list);
      setSummary(totals);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Não foi possível carregar suas metas.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const ordered = useMemo(
    () => [...goals].sort((a, b) => {
      if (a.status === "COMPLETED" && b.status !== "COMPLETED") return 1;
      if (b.status === "COMPLETED" && a.status !== "COMPLETED") return -1;
      return b.updatedAt.localeCompare(a.updatedAt);
    }),
    [goals],
  );

  function reset() {
    setEditing(null);
    setTitle("");
    setTarget("");
    setInitial("");
    setTargetDate("");
    setCategory("EMERGENCY");
    setPriority("MEDIUM");
    setNotes("");
  }

  function edit(goal: FinancialGoal) {
    setEditing(goal.id);
    setTitle(goal.title);
    setTarget(String(goal.targetAmount));
    setInitial(String(goal.initialAmount));
    setTargetDate(goal.targetDate ?? "");
    setCategory(goal.category);
    setPriority(goal.priority);
    setNotes(goal.notes ?? "");
    setMessage(null);
  }

  async function submit() {
    const targetValue = Number(target.replace(",", "."));
    if (!title.trim() || !Number.isFinite(targetValue) || targetValue <= 0) {
      setError("Informe um nome e um valor desejado maior que zero.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const payload = {
        title: title.trim(),
        category,
        targetAmount: targetValue,
        initialAmount: Number(initial.replace(",", ".")) || 0,
        targetDate: targetDate.trim() || null,
        priority,
        notes: notes.trim() || null,
      };
      if (editing) {
        await api.patch<FinancialGoal>(`/api/v1/goals/${editing}`, payload);
        setMessage("Meta atualizada.");
      } else {
        await api.post<FinancialGoal>("/api/v1/goals", payload);
        setMessage("Meta criada.");
      }
      reset();
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Não foi possível salvar a meta.");
    } finally {
      setSaving(false);
    }
  }

  async function addEntry(goalId: string) {
    const amount = Number(entryAmount.replace(",", "."));
    if (!Number.isFinite(amount) || amount <= 0) {
      setError("Informe um valor maior que zero.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await api.post<FinancialGoal>(`/api/v1/goals/${goalId}/entries`, {
        kind: entryKind,
        amount,
      });
      setEntryAmount("");
      setEntryGoal(null);
      setMessage(entryKind === "CONTRIBUTION" ? "Aporte registrado." : "Retirada registrada.");
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Não foi possível registrar.");
    } finally {
      setSaving(false);
    }
  }

  async function toggle(goal: FinancialGoal) {
    setSaving(true);
    try {
      await api.patch<FinancialGoal>(`/api/v1/goals/${goal.id}`, {
        status: goal.status === "PAUSED" ? "ACTIVE" : "PAUSED",
      });
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Não foi possível alterar o status.");
    } finally {
      setSaving(false);
    }
  }

  async function remove(goal: FinancialGoal) {
    setSaving(true);
    try {
      await api.delete<void>(`/api/v1/goals/${goal.id}`);
      await load();
      setMessage("Meta excluída.");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Não foi possível excluir a meta.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Screen>
      <StackHeader title="Metas financeiras" eyebrow="SEU PLANO" />

      {error ? <Alert>{error}</Alert> : null}
      {message ? <Alert tone="success">{message}</Alert> : null}

      <Card tone="accent" style={styles.summary}>
        <View style={styles.summaryHeader}>
          <Target size={17} color={palette.accent} />
          <AppText variant="caption" color={palette.accent}>RESUMO DAS METAS</AppText>
        </View>
        <AppText variant="display" style={styles.summaryValue}>
          {summary?.progressPercent ?? 0}%
        </AppText>
        <AppText variant="small" color={palette.textSecondary}>
          {money(summary?.currentAmount ?? 0)} de {money(summary?.targetAmount ?? 0)}
        </AppText>
        <AppText variant="caption" color={palette.textMuted}>
          {summary?.active ?? 0} ativas · {summary?.paused ?? 0} pausadas · {summary?.completed ?? 0} concluídas
        </AppText>
      </Card>

      <Card style={styles.form}>
        <AppText variant="title">{editing ? "Editar meta" : "Nova meta"}</AppText>
        <TextField label="Nome" value={title} onChangeText={setTitle} placeholder="Reserva de emergência" />
        <View style={styles.choiceRow}>
          {categories.map((item) => (
            <Choice key={item.value} label={item.label} selected={category === item.value} onPress={() => setCategory(item.value)} />
          ))}
        </View>
        <View style={styles.two}>
          <TextField label="Valor desejado" value={target} onChangeText={setTarget} keyboardType="decimal-pad" placeholder="10000,00" containerStyle={styles.flex} />
          <TextField label="Valor inicial" value={initial} onChangeText={setInitial} keyboardType="decimal-pad" placeholder="0,00" containerStyle={styles.flex} />
        </View>
        <View style={styles.two}>
          <TextField label="Prazo (AAAA-MM-DD)" value={targetDate} onChangeText={setTargetDate} placeholder="2027-12-31" containerStyle={styles.flex} />
          <View style={styles.flex}>
            <AppText variant="label" color={palette.textSecondary}>Prioridade</AppText>
            <View style={styles.choiceRow}>
              {priorities.map((item) => (
                <Choice key={item.value} label={item.label} selected={priority === item.value} onPress={() => setPriority(item.value)} />
              ))}
            </View>
          </View>
        </View>
        <TextField label="Observações" value={notes} onChangeText={setNotes} placeholder="Opcional" />
        <Button label={editing ? "Salvar alterações" : "Criar meta"} onPress={() => void submit()} loading={saving} fullWidth />
        {editing ? <Button label="Cancelar edição" variant="ghost" onPress={reset} fullWidth /> : null}
      </Card>

      {loading ? <AppText variant="small" color={palette.textMuted}>Carregando metas…</AppText> : null}

      {ordered.map((goal) => (
        <Card key={goal.id} style={styles.goal}>
          <View style={styles.goalHeader}>
            <View style={styles.flex}>
              <AppText variant="caption" color={palette.accent}>
                {goal.category} · {goal.priority}
              </AppText>
              <AppText variant="title">{goal.title}</AppText>
              <AppText variant="caption" color={palette.textMuted}>
                {goal.status === "COMPLETED" ? "Concluída" : goal.status === "PAUSED" ? "Pausada" : "Ativa"} · prazo {dateLabel(goal.targetDate)}
              </AppText>
            </View>
            <View style={styles.actions}>
              <Pressable accessibilityLabel="Editar meta" onPress={() => edit(goal)} hitSlop={8}>
                <Pencil size={15} color={palette.textMuted} />
              </Pressable>
              <Pressable accessibilityLabel="Excluir meta" onPress={() => void remove(goal)} hitSlop={8}>
                <Trash2 size={15} color={palette.textMuted} />
              </Pressable>
            </View>
          </View>

          <View style={styles.valueRow}>
            <AppText variant="title">{money(goal.currentAmount)}</AppText>
            <AppText variant="caption" color={palette.textMuted}>de {money(goal.targetAmount)}</AppText>
          </View>
          <ProgressBar value={goal.progressPercent} />
          <AppText variant="caption" color={palette.textMuted}>
            {goal.status === "COMPLETED" ? "Objetivo atingido." : `Faltam ${money(goal.remainingAmount)}.`}
          </AppText>
          {goal.projectedCompletionDate && goal.status !== "COMPLETED" ? (
            <AppText variant="caption" color={palette.textMuted}>
              Projeção: {dateLabel(goal.projectedCompletionDate)} · {goal.projectionBasis}
            </AppText>
          ) : null}

          <View style={styles.goalActions}>
            <Button label="Aportar" variant="secondary" size="sm" onPress={() => { setEntryGoal(goal.id); setEntryKind("CONTRIBUTION"); }} leftIcon={<ArrowUpRight size={14} color={palette.text} />} />
            <Button label="Retirar" variant="secondary" size="sm" onPress={() => { setEntryGoal(goal.id); setEntryKind("WITHDRAWAL"); }} leftIcon={<ArrowDownRight size={14} color={palette.text} />} />
            <Button label={goal.status === "PAUSED" ? "Retomar" : "Pausar"} variant="secondary" size="sm" onPress={() => void toggle(goal)} leftIcon={goal.status === "PAUSED" ? <Play size={14} color={palette.text} /> : <Pause size={14} color={palette.text} />} />
          </View>

          {entryGoal === goal.id ? (
            <View style={styles.entry}>
              <AppText variant="caption" color={palette.accent}>
                {entryKind === "CONTRIBUTION" ? "REGISTRAR APORTE" : "REGISTRAR RETIRADA"}
              </AppText>
              <View style={styles.entryRow}>
                <TextField value={entryAmount} onChangeText={setEntryAmount} keyboardType="decimal-pad" placeholder="Valor" containerStyle={styles.flex} />
                <Button label="Registrar" size="sm" onPress={() => void addEntry(goal.id)} loading={saving} />
              </View>
            </View>
          ) : null}
        </Card>
      ))}

      {!loading && ordered.length === 0 ? (
        <Card style={styles.empty}>
          <CheckCircle2 size={24} color={palette.accent} />
          <AppText variant="title">Nenhuma meta ainda</AppText>
          <AppText variant="small" color={palette.textSecondary}>
            Crie uma reserva de emergência ou um objetivo pessoal para começar.
          </AppText>
        </Card>
      ) : null}

      <Button label="Voltar ao início" variant="ghost" onPress={() => router.replace("/(tabs)")} fullWidth />
    </Screen>
  );
}

function Choice({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected }} onPress={onPress} style={[styles.choice, selected && styles.choiceSelected]}>
      <AppText variant="caption" color={selected ? palette.black : palette.textSecondary}>{label}</AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  summary: { gap: spacing.xxs },
  summaryHeader: { flexDirection: "row", alignItems: "center", gap: spacing.xs },
  summaryValue: { fontSize: 38, lineHeight: 44 },
  form: { gap: spacing.sm },
  two: { flexDirection: "row", gap: spacing.sm },
  flex: { flex: 1 },
  choiceRow: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 4 },
  choice: {
    minHeight: 34,
    paddingHorizontal: 10,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: palette.border,
    justifyContent: "center",
  },
  choiceSelected: { backgroundColor: palette.accent, borderColor: palette.accent },
  goal: { gap: spacing.xs },
  goalHeader: { flexDirection: "row", gap: spacing.sm },
  actions: { flexDirection: "row", gap: spacing.sm },
  valueRow: { flexDirection: "row", alignItems: "baseline", gap: spacing.xs, marginTop: spacing.xs },
  goalActions: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: spacing.xs },
  entry: { gap: spacing.xs, marginTop: spacing.xs, padding: spacing.sm, borderRadius: radii.md, backgroundColor: palette.surfaceMuted },
  entryRow: { flexDirection: "row", gap: spacing.xs, alignItems: "flex-end" },
  empty: { alignItems: "center", gap: spacing.xs },
});
