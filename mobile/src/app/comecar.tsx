import { useEffect, useMemo, useState } from "react";import { Pressable, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import { Check, Sparkles } from "lucide-react-native";
import { Alert } from "@/components/ui/Alert";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { Screen } from "@/components/ui/Screen";
import { StackHeader } from "@/components/ui/StackHeader";
import { TextField } from "@/components/ui/TextField";
import { api, ApiError } from "@/services/api/client";
import { useAuthStore } from "@/stores/auth-store";
import { palette, radii, spacing } from "@/theme";
import type {
  EmergencyReserve,
  FinancialHealth,
  FinancialSituation,
  HighInterestDebt,
  KnowledgeLevel,
  LearningPreference,
  OnboardingAnswers,
  OnboardingGoal,
  SpendingTrigger,
  StudyDay,
} from "@/types/api";

type Option<T extends string> = { value: T; label: string };
const goals: Option<OnboardingGoal>[] = [
  { value: "DEBT", label: "Sair das dívidas" },
  { value: "INVEST", label: "Começar a investir" },
  { value: "MULTIPLY", label: "Multiplicar o que tenho" },
  { value: "ORGANIZE", label: "Organizar minha vida" },
  { value: "WEALTH", label: "Construir patrimônio" },
];
const situations: Option<FinancialSituation>[] = [
  { value: "IN_DEBT", label: "Endividado(a)" },
  { value: "FROM_ZERO", label: "Começando do zero" },
  { value: "CAN_SAVE", label: "Consigo guardar" },
  { value: "INVESTOR", label: "Já invisto" },
];
const reserves: Option<EmergencyReserve>[] = [
  { value: "NONE", label: "Não tenho" },
  { value: "LESS_THAN_1", label: "Menos de 1 mês" },
  { value: "ONE_TO_3", label: "1 a 3 meses" },
  { value: "THREE_TO_6", label: "3 a 6 meses" },
  { value: "MORE_THAN_6", label: "Mais de 6 meses" },
  { value: "PREFER_NOT", label: "Prefiro não dizer" },
];
const debts: Option<HighInterestDebt>[] = [
  { value: "NONE", label: "Nenhuma" },
  { value: "CREDIT_CARD", label: "Cartão" },
  { value: "OVERDRAFT", label: "Cheque especial" },
  { value: "LOANS", label: "Empréstimos" },
  { value: "MULTIPLE", label: "Várias" },
  { value: "PREFER_NOT", label: "Prefiro não dizer" },
];
const learning: Option<LearningPreference>[] = [
  { value: "VIDEOS", label: "Vídeos" },
  { value: "TEXTS", label: "Textos" },
  { value: "PRACTICE", label: "Praticando" },
  { value: "MIX", label: "Um pouco de cada" },
];
const knowledge: Option<KnowledgeLevel>[] = [
  { value: "ZERO", label: "Do zero" },
  { value: "BASIC", label: "O básico" },
  { value: "INTERMEDIATE", label: "Já entendo" },
  { value: "ADVANCED", label: "Quero aprofundar" },
];
const triggers: Option<SpendingTrigger>[] = [
  { value: "DELIVERY", label: "Delivery" },
  { value: "SHOPPING", label: "Compras" },
  { value: "SOCIAL", label: "Sair" },
  { value: "SUBSCRIPTIONS", label: "Assinaturas" },
  { value: "IMPULSE", label: "Impulso" },
  { value: "NONE", label: "Nenhum" },
];
const days: Option<StudyDay>[] = [
  { value: "MON", label: "Seg" },
  { value: "TUE", label: "Ter" },
  { value: "WED", label: "Qua" },
  { value: "THU", label: "Qui" },
  { value: "FRI", label: "Sex" },
  { value: "SAT", label: "Sáb" },
  { value: "SUN", label: "Dom" },
];
const times = ["07:00", "12:00", "18:00", "19:00", "20:00", "21:00"];

function cents(value: string): number | null {
  const normalized = value.replace(/[^\d,.-]/g, "").replace(/\./g, "").replace(",", ".");
  const parsed = Number.parseFloat(normalized);
  return Number.isFinite(parsed) ? Math.round(parsed * 100) : null;
}

export default function OnboardingScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const user = useAuthStore((state) => state.user);
  const setUser = useAuthStore((state) => state.setUser);
  useEffect(() => {
    if (!user) return;
    void api.post("/api/v1/onboarding/start").catch(() => {
      // Analytics é melhor esforço.
    });
  }, [user]);
  const [step, setStep] = useState(0);
  const [name, setName] = useState(user?.name ?? "");
  const [selectedGoals, setGoals] = useState<OnboardingGoal[]>([]);
  const [selectedSituations, setSituations] = useState<FinancialSituation[]>([]);
  const [income, setIncome] = useState("");
  const [savings, setSavings] = useState("");
  const [expenses, setExpenses] = useState("");
  const [reserve, setReserve] = useState<EmergencyReserve | null>(null);
  const [debt, setDebt] = useState<HighInterestDebt | null>(null);
  const [preference, setPreference] = useState<LearningPreference | null>(null);
  const [level, setLevel] = useState<KnowledgeLevel | null>(null);
  const [selectedTriggers, setTriggers] = useState<SpendingTrigger[]>(["NONE"]);
  const [selectedDays, setDays] = useState<StudyDay[]>([]);
  const [studyTime, setStudyTime] = useState("19:00");
  const [health, setHealth] = useState<FinancialHealth | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const answers = useMemo<OnboardingAnswers | null>(() => {
    if (selectedGoals.length === 0 || selectedSituations.length === 0 ||
        !reserve || !debt || !preference || !level || selectedDays.length === 0) return null;
    return {
      goal: selectedGoals[0],
      goals: selectedGoals,
      financialSituation: selectedSituations[0],
      financialSituations: selectedSituations,
      incomeCents: cents(income),
      savingsCapacityCents: cents(savings),
      essentialExpensesCents: cents(expenses),
      emergencyReserve: reserve,
      highInterestDebt: debt,
      learningPreference: preference,
      knowledgeLevel: level,
      spendingTriggers: selectedTriggers.length ? selectedTriggers : ["NONE"],
      studyDays: selectedDays,
      studyTime,
    };
  }, [selectedGoals, selectedSituations, income, savings, expenses, reserve, debt,
      preference, level, selectedTriggers, selectedDays, studyTime]);

  function toggle<T>(value: T, values: T[], set: (next: T[]) => void, max: number) {
    if (values.includes(value)) {
      set(values.filter((item) => item !== value));
    } else if (values.length < max) {
      set([...values, value]);
    }
  }

  async function estimate() {
    if (!answers) {
      setError("Responda às etapas obrigatórias para continuar.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      setHealth(await api.post<FinancialHealth>("/api/v1/onboarding/estimate", answers));
      setStep(4);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Não foi possível calcular seu perfil.");
    } finally {
      setBusy(false);
    }
  }

  async function finish() {
    if (!answers || name.trim().length < 2) {
      setError("Informe seu nome para concluir.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await api.put("/api/v1/onboarding/me", { name: name.trim(), answers });
      if (user) setUser({ ...user, name: name.trim() });
      await queryClient.invalidateQueries({ queryKey: ["onboarding"] });
      router.replace("/(tabs)");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Não foi possível salvar seu perfil.");
    } finally {
      setBusy(false);
    }
  }

  const totalSteps = 5;
  const canContinue = step === 0 ? selectedGoals.length > 0 && selectedSituations.length > 0
    : step === 1 ? !!reserve && !!debt
      : step === 2 ? !!preference && !!level
        : step === 3 ? selectedDays.length > 0 : true;

  return (
    <Screen>
      <StackHeader title="Vamos conhecer você" eyebrow="SEU PERFIL" />
      <ProgressBar value={((step + 1) / totalSteps) * 100} />
      <AppText variant="caption" color={palette.textMuted} style={styles.step}>
        ETAPA {step + 1} DE {totalSteps}
      </AppText>
      {error ? <Alert>{error}</Alert> : null}

      {step === 0 ? (
        <>
          <Section title="O que você quer alcançar?" hint="Escolha até 5.">
            {goals.map((option) => (
              <Choice key={option.value} label={option.label}
                selected={selectedGoals.includes(option.value)}
                onPress={() => toggle(option.value, selectedGoals, setGoals, 5)} />
            ))}
          </Section>
          <Section title="Como está sua vida financeira?" hint="Escolha até 4.">
            {situations.map((option) => (
              <Choice key={option.value} label={option.label}
                selected={selectedSituations.includes(option.value)}
                onPress={() => toggle(option.value, selectedSituations, setSituations, 4)} />
            ))}
          </Section>
        </>
      ) : null}

      {step === 1 ? (
        <>
          <Section title="Valores aproximados" hint="Opcional. Ajude a personalizar seu plano.">
            <TextField label="Renda mensal (R$)" keyboardType="numeric" value={income}
              onChangeText={setIncome} placeholder="3.000,00" />
            <TextField label="Quanto consegue guardar por mês (R$)" keyboardType="numeric"
              value={savings} onChangeText={setSavings} placeholder="300,00" />
            <TextField label="Gastos essenciais por mês (R$)" keyboardType="numeric"
              value={expenses} onChangeText={setExpenses} placeholder="2.000,00" />
          </Section>
          <Section title="Reserva de emergência">
            {reserves.map((option) => (
              <Choice key={option.value} label={option.label} selected={reserve === option.value}
                onPress={() => setReserve(option.value)} />
            ))}
          </Section>
          <Section title="Dívidas de juros altos">
            {debts.map((option) => (
              <Choice key={option.value} label={option.label} selected={debt === option.value}
                onPress={() => setDebt(option.value)} />
            ))}
          </Section>
        </>
      ) : null}

      {step === 2 ? (
        <>
          <Section title="Como prefere aprender?">
            {learning.map((option) => (
              <Choice key={option.value} label={option.label} selected={preference === option.value}
                onPress={() => setPreference(option.value)} />
            ))}
          </Section>
          <Section title="Quanto você já sabe?">
            {knowledge.map((option) => (
              <Choice key={option.value} label={option.label} selected={level === option.value}
                onPress={() => setLevel(option.value)} />
            ))}
          </Section>
          <Section title="O que mais puxa seu gasto?" hint="Escolha até 6.">
            {triggers.map((option) => (
              <Choice key={option.value} label={option.label}
                selected={selectedTriggers.includes(option.value)}
                onPress={() => toggle(option.value, selectedTriggers, setTriggers, 6)} />
            ))}
          </Section>
        </>
      ) : null}

      {step === 3 ? (
        <>
          <Section title="Quando quer estudar?" hint="Escolha os dias da semana.">
            {days.map((option) => (
              <Choice key={option.value} label={option.label}
                selected={selectedDays.includes(option.value)}
                onPress={() => toggle(option.value, selectedDays, setDays, 7)} />
            ))}
          </Section>
          <Section title="Horário preferido">
            {times.map((time) => (
              <Choice key={time} label={time} selected={studyTime === time}
                onPress={() => setStudyTime(time)} />
            ))}
          </Section>
          <TextField label="Como podemos te chamar?" value={name} onChangeText={setName}
            placeholder="Seu nome" autoCapitalize="words" />
        </>
      ) : null}

      {step === 4 && health ? (
        <>
          <Card tone="accent" style={styles.result}>
            <View style={styles.resultIcon}><Sparkles size={22} color={palette.accent} /></View>
            <AppText variant="display" style={styles.score}>
              {health.score ?? "—"}
            </AppText>
            <AppText variant="title">{health.bandLabel}</AppText>
            <AppText variant="small" color={palette.textSecondary}>
              {health.recommendation}
            </AppText>
          </Card>
          <Card>
            <AppText variant="title">Seu próximo passo</AppText>
            <AppText variant="small" color={palette.textSecondary} style={styles.resultText}>
              {health.opportunityLabel}. Vamos usar suas respostas para personalizar sua trilha.
            </AppText>
          </Card>
        </>
      ) : null}

      <View style={styles.actions}>
        {step > 0 ? (
          <Button label="Voltar" variant="secondary" onPress={() => setStep(step - 1)} />
        ) : null}
        {step < 3 ? (
          <Button label="Continuar" onPress={() => setStep(step + 1)} disabled={!canContinue} />
        ) : step === 3 ? (
          <Button label="Calcular meu perfil" onPress={() => void estimate()} loading={busy}
            disabled={!canContinue} />
        ) : (
          <Button label="Salvar e começar" onPress={() => void finish()} loading={busy} />
        )}
      </View>
    </Screen>
  );
}

function Section({ title, hint, children }: {
  title: string; hint?: string; children: React.ReactNode;
}) {
  return (
    <View style={styles.section}>
      <AppText variant="title">{title}</AppText>
      {hint ? <AppText variant="caption" color={palette.textMuted}>{hint}</AppText> : null}
      <View style={styles.options}>{children}</View>
    </View>
  );
}

function Choice({ label, selected, onPress }: {
  label: string; selected: boolean; onPress: () => void;
}) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected }}
      onPress={onPress} style={[styles.choice, selected && styles.choiceSelected]}>
      <AppText variant="small" color={selected ? palette.black : palette.textSecondary}>
        {label}
      </AppText>
      {selected ? <Check size={14} color={palette.black} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  step: { marginTop: spacing.xs, letterSpacing: 1 },
  section: { marginTop: spacing.lg, gap: spacing.xs },
  options: { flexDirection: "row", flexWrap: "wrap", gap: spacing.xs, marginTop: spacing.xxs },
  choice: {
    minHeight: 44, borderRadius: radii.md, borderWidth: 1, borderColor: palette.border,
    backgroundColor: palette.surface, paddingHorizontal: spacing.md,
    flexDirection: "row", alignItems: "center", gap: spacing.xs,
  },
  choiceSelected: { backgroundColor: palette.accent, borderColor: palette.accent },
  result: { alignItems: "center", gap: spacing.xs, marginTop: spacing.lg },
  resultIcon: {
    width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center",
    backgroundColor: palette.surfaceMuted, borderWidth: 1, borderColor: palette.accentBorder,
  },
  score: { fontSize: 48, lineHeight: 52 },
  resultText: { marginTop: spacing.xxs },
  actions: { flexDirection: "row", gap: spacing.sm, marginTop: spacing.xl },
});
