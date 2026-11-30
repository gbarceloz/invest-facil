import { useMemo, useState } from "react";
import {
  Alert as NativeAlert,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
} from "react-native";
import {
  Calculator,
  PiggyBank,
  Save,
  Sparkles,
  Trash2,
  TrendingUp,
  Wallet,
} from "lucide-react-native";
import { Defs, LinearGradient, Path, Stop, Svg } from "react-native-svg";
import { AppText } from "@/components/ui/AppText";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Disclaimer } from "@/components/ui/Disclaimer";
import { LabCompletion } from "@/components/learning/LabCompletion";
import { Screen } from "@/components/ui/Screen";
import { StackHeader } from "@/components/ui/StackHeader";
import { TextField } from "@/components/ui/TextField";
import {
  useCalculateScenario,
  useDeleteScenario,
  useSaveScenario,
  useSavedScenarios,
} from "@/features/simulator/queries";
import { ApiError } from "@/services/api/client";
import { layout, palette, radii, spacing } from "@/theme";
import { dateShort, money, percent } from "@/utils/format";
import type { SavedScenario, ScenarioInput, ScenarioResult } from "@/types/api";

const PRESETS = [
  { label: "Conservador", rate: 6 },
  { label: "Moderado", rate: 8 },
  { label: "Arrojado", rate: 12 },
];

interface FormState {
  initialAmount: string;
  monthlyContribution: string;
  months: string;
  annualRate: string;
  inflationRate: string;
}

const DEFAULT_FORM: FormState = {
  initialAmount: "1000",
  monthlyContribution: "200",
  months: "120",
  annualRate: "8",
  inflationRate: "4",
};

function parseNumber(value: string): number {
  const normalized = value.replace(/\./g, "").replace(",", ".").replace(/[^\d.-]/g, "");
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : 0;
}

function toInput(form: FormState, rate = form.annualRate): ScenarioInput {
  return {
    initialAmount: parseNumber(form.initialAmount),
    monthlyContribution: parseNumber(form.monthlyContribution),
    months: Math.round(parseNumber(form.months)) || 1,
    annualRate: parseNumber(rate),
    inflationRate: parseNumber(form.inflationRate),
  };
}

export default function SimulatorScreen() {
  const { width } = useWindowDimensions();
  const calculate = useCalculateScenario();
  const save = useSaveScenario();
  const remove = useDeleteScenario();
  const savedQuery = useSavedScenarios();

  const [form, setForm] = useState<FormState>(DEFAULT_FORM);
  const [result, setResult] = useState<ScenarioResult | null>(null);
  const [calculatedInput, setCalculatedInput] = useState<ScenarioInput | null>(null);
  const [comparison, setComparison] = useState<Array<{ label: string; result: ScenarioResult }>>([]);
  const [name, setName] = useState("Meu plano de longo prazo");
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const saved = savedQuery.data ?? [];
  const chartWidth = Math.min(width - layout.screenPadding * 2 - spacing.md * 2, 520);
  const chart = useMemo(() => buildSimulatorChart(result, chartWidth, 190), [result, chartWidth]);

  function update(field: keyof FormState, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
    setResult(null);
    setComparison([]);
    setCalculatedInput(null);
    setToast(null);
  }

  async function handleCalculate() {
    setError(null);
    setToast(null);
    const input = toInput(form);

    if (input.months < 1 || input.months > 600) {
      setError("O prazo deve ficar entre 1 e 600 meses.");
      return;
    }
    if (input.annualRate < 0 || input.annualRate > 100) {
      setError("A taxa anual deve ficar entre 0% e 100%.");
      return;
    }
    if (input.inflationRate < 0 || input.inflationRate > 100) {
      setError("A inflação deve ficar entre 0% e 100%.");
      return;
    }
    if (input.initialAmount < 0 || input.monthlyContribution < 0) {
      setError("Os valores não podem ser negativos.");
      return;
    }

    try {
      const [main, ...others] = await Promise.all([
        calculate.mutateAsync(input),
        ...PRESETS.map((preset) =>
          calculate.mutateAsync(toInput(form, String(preset.rate))),
        ),
      ]);
      setResult(main);
      setCalculatedInput(input);
      setComparison(
        others.map((item, index) => ({
          label: PRESETS[index]?.label ?? `Cenário ${index + 1}`,
          result: item,
        })),
      );
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Não foi possível calcular a simulação.",
      );
    }
  }

  async function handleSave() {
    if (!result) return;
    setError(null);
    setToast(null);
    try {
      await save.mutateAsync({
        name: name.trim() || "Minha simulação",
        scenario: calculatedInput ?? toInput(form),
      });
      setToast("Cenário salvo. A primeira simulação pode desbloquear uma conquista.");
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Não foi possível salvar a simulação.",
      );
    }
  }

  function handleDelete(item: SavedScenario) {
    NativeAlert.alert("Excluir cenário", `Excluir “${item.name}”?`, [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Excluir",
        style: "destructive",
        onPress: () => remove.mutate(item.id),
      },
    ]);
  }

  return (
    <Screen refreshing={savedQuery.isRefetching} onRefresh={() => void savedQuery.refetch()}>
      <StackHeader title="Simulador" eyebrow="Planeje" />

      <View style={styles.header}>
        <AppText variant="display">Veja o efeito do tempo.</AppText>
        <AppText variant="small" color={palette.textSecondary} style={styles.subtitle}>
          Juros compostos com aportes mensais. Taxa hipotética, sem promessa de retorno.
        </AppText>
      </View>

      <Card>
        <View style={styles.cardTitle}>
          <View style={styles.cardTitleIcon}>
            <Calculator size={16} color={palette.accent} />
          </View>
          <View>
            <AppText variant="title">Seu cenário</AppText>
            <AppText variant="small" color={palette.textMuted} style={styles.cardSubtitle}>
              Ajuste os valores e calcule
            </AppText>
          </View>
        </View>

        <View style={styles.fields}>
          <View style={styles.fieldRow}>
            <TextField
              label="Capital inicial (R$)"
              value={form.initialAmount}
              onChangeText={(value) => update("initialAmount", value)}
              keyboardType="decimal-pad"
              containerStyle={styles.field}
            />
            <TextField
              label="Aporte mensal (R$)"
              value={form.monthlyContribution}
              onChangeText={(value) => update("monthlyContribution", value)}
              keyboardType="decimal-pad"
              containerStyle={styles.field}
            />
          </View>
          <View style={styles.fieldRow}>
            <TextField
              label="Prazo (meses)"
              value={form.months}
              onChangeText={(value) => update("months", value)}
              keyboardType="number-pad"
              containerStyle={styles.field}
            />
            <TextField
              label="Taxa anual (%)"
              value={form.annualRate}
              onChangeText={(value) => update("annualRate", value)}
              keyboardType="decimal-pad"
              containerStyle={styles.field}
            />
          </View>
          <TextField
            label="Inflação anual (%)"
            value={form.inflationRate}
            onChangeText={(value) => update("inflationRate", value)}
            keyboardType="decimal-pad"
          />
        </View>

        <View style={styles.presets}>
          {PRESETS.map((preset) => (
            <Pressable
              key={preset.label}
              accessibilityRole="button"
              accessibilityState={{ selected: form.annualRate === String(preset.rate) }}
              onPress={() => update("annualRate", String(preset.rate))}
              style={[
                styles.preset,
                form.annualRate === String(preset.rate) && styles.presetActive,
              ]}
            >
              <AppText
                variant="caption"
                color={form.annualRate === String(preset.rate) ? palette.black : palette.textMuted}
                style={styles.presetText}
              >
                {preset.label} · {preset.rate}%
              </AppText>
            </Pressable>
          ))}
        </View>

        {error ? (
          <View style={styles.alert}>
            <Alert>{error}</Alert>
          </View>
        ) : null}

        <Button
          label="Calcular cenário"
          onPress={handleCalculate}
          loading={calculate.isPending}
          fullWidth
          leftIcon={<Calculator size={15} color={palette.black} />}
          style={styles.calculate}
        />
      </Card>

      {result ? (
        <>
          <Card tone="accent" style={styles.resultCard}>
            <View style={styles.resultHeader}>
              <View>
                <AppText variant="caption" color={palette.accent} style={styles.resultEyebrow}>
                  Resultado simulado
                </AppText>
                <AppText variant="numeric" style={styles.resultValue}>
                  {money(result.finalAmount)}
                </AppText>
                <AppText variant="small" color={palette.textMuted} style={styles.resultHint}>
                  valor nominal ao final de {calculatedInput?.months ?? 0} meses
                </AppText>
              </View>
              <View style={styles.resultIcon}>
                <TrendingUp size={22} color={palette.accent} />
              </View>
            </View>

            <View style={styles.resultMetrics}>
              <ResultMetric label="investido" value={money(result.investedAmount)} icon={<Wallet size={13} color={palette.textMuted} />} />
              <ResultMetric label="juros" value={money(result.interestAmount)} icon={<PiggyBank size={13} color={palette.textMuted} />} accent />
              <ResultMetric label="poder de compra" value={money(result.realFinalAmount)} icon={<Sparkles size={13} color={palette.textMuted} />} />
            </View>
            <AppText variant="caption" color={palette.textFaint} style={styles.monthlyRate}>
              taxa mensal equivalente: {percent(Number(result.monthlyRate), 3)}
            </AppText>
          </Card>

          <Card style={styles.chartCard}>
            <View style={styles.chartHeader}>
              <AppText variant="h2">Evolução</AppText>
              <View style={styles.legend}>
                <Legend color={palette.accent} label="patrimônio" />
                <Legend color={palette.textMuted} label="investido" />
              </View>
            </View>
            {chart ? (
              <Svg width={chartWidth} height={190} style={styles.chart}>
                <Defs>
                  <LinearGradient id="simArea" x1="0" y1="0" x2="0" y2="1">
                    <Stop offset="0" stopColor={palette.accent} stopOpacity={0.24} />
                    <Stop offset="1" stopColor={palette.accent} stopOpacity={0} />
                  </LinearGradient>
                </Defs>
                <Path d={chart.area} fill="url(#simArea)" />
                <Path d={chart.balance} fill="none" stroke={palette.accent} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
                <Path d={chart.contributed} fill="none" stroke={palette.textMuted} strokeWidth={1.5} strokeDasharray="4 4" strokeLinejoin="round" />
              </Svg>
            ) : (
              <AppText variant="small" color={palette.textMuted} style={styles.chartEmpty}>
                Série indisponível para este cenário.
              </AppText>
            )}
          </Card>

          <View style={styles.comparison}>
            <AppText variant="h2" style={styles.sectionTitle}>
              Comparação de taxas
            </AppText>
            <View style={styles.comparisonGrid}>
              {comparison.map((item) => (
                <View key={item.label} style={styles.comparisonCard}>
                  <AppText variant="caption" color={palette.textMuted} style={styles.comparisonLabel}>
                    {item.label}
                  </AppText>
                  <AppText variant="title" style={styles.comparisonValue}>
                    {money(item.result.finalAmount)}
                  </AppText>
                </View>
              ))}
            </View>
          </View>

          <Card>
            <AppText variant="title">Salvar simulação</AppText>
            <AppText variant="small" color={palette.textMuted} style={styles.saveHint}>
              Guarde o cenário na sua conta. A primeira simulação salva pode desbloquear
              uma conquista.
            </AppText>
            <TextField
              value={name}
              onChangeText={setName}
              placeholder="Nome do cenário"
              maxLength={120}
              containerStyle={styles.saveField}
            />
            {toast ? (
              <View style={styles.alert}>
                <Alert tone="success">{toast}</Alert>
              </View>
            ) : null}
            <Button
              label="Salvar cenário"
              onPress={handleSave}
              loading={save.isPending}
              fullWidth
              leftIcon={<Save size={15} color={palette.black} />}
            />
          </Card>
        </>
      ) : null}

      <View style={styles.savedSection}>
        <View style={styles.savedHeader}>
          <AppText variant="h2">Cenários salvos</AppText>
          <AppText variant="caption" color={palette.textMuted} style={styles.savedCount}>
            {saved.length}
          </AppText>
        </View>
        {savedQuery.isLoading && saved.length === 0 ? (
          <Card>
            <AppText variant="small" color={palette.textMuted}>
              Carregando cenários…
            </AppText>
          </Card>
        ) : saved.length === 0 ? (
          <Card>
            <AppText variant="small" color={palette.textMuted}>
              Nenhum cenário salvo ainda. Calcule e salve seu primeiro plano.
            </AppText>
          </Card>
        ) : (
          <View style={styles.savedList}>
            {saved.map((item) => (
              <View key={item.id} style={styles.savedItem}>
                <View style={styles.savedIcon}>
                  <PiggyBank size={16} color={palette.accent} />
                </View>
                <View style={styles.savedInfo}>
                  <AppText variant="small" numberOfLines={1} style={styles.savedName}>
                    {item.name}
                  </AppText>
                  <AppText variant="caption" color={palette.textMuted} style={styles.savedMeta}>
                    {money(item.finalAmount)} · {dateShort(item.createdAt)}
                  </AppText>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Excluir ${item.name}`}
                  onPress={() => handleDelete(item)}
                  hitSlop={8}
                  style={styles.delete}
                >
                  <Trash2 size={15} color={palette.textMuted} />
                </Pressable>
              </View>
            ))}
          </View>
        )}
      </View>

      <LabCompletion ready={Boolean(result)} />
      <Disclaimer />
    </Screen>
  );
}

function ResultMetric({
  label,
  value,
  icon,
  accent = false,
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
  accent?: boolean;
}) {
  return (
    <View style={styles.resultMetric}>
      <View style={styles.resultMetricLabel}>
        {icon}
        <AppText variant="caption" color={palette.textMuted} style={styles.resultMetricText}>
          {label}
        </AppText>
      </View>
      <AppText variant="title" color={accent ? palette.accent : palette.text} style={styles.resultMetricValue}>
        {value}
      </AppText>
    </View>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <View style={styles.legendItem}>
      <View style={[styles.legendDot, { backgroundColor: color }]} />
      <AppText variant="caption" color={palette.textMuted} style={styles.legendText}>
        {label}
      </AppText>
    </View>
  );
}

function buildSimulatorChart(result: ScenarioResult | null, width: number, height: number) {
  if (!result || result.series.length < 2) return null;
  const series = result.series;
  const max = Math.max(...series.map((point) => Number(point.balance)), 1);
  const padding = 6;
  const inner = height - padding * 2;
  const x = (index: number) => (index / (series.length - 1)) * width;
  const y = (value: number) => padding + (1 - value / max) * inner;

  const balance = series
    .map((point, index) => `${index === 0 ? "M" : "L"} ${x(index).toFixed(2)} ${y(Number(point.balance)).toFixed(2)}`)
    .join(" ");
  const contributed = series
    .map((point, index) => `${index === 0 ? "M" : "L"} ${x(index).toFixed(2)} ${y(Number(point.contributed)).toFixed(2)}`)
    .join(" ");
  const area = `${balance} L ${width} ${height} L 0 ${height} Z`;

  return { balance, contributed, area };
}

const styles = StyleSheet.create({
  header: {
    marginBottom: spacing.md,
  },
  subtitle: {
    marginTop: spacing.xs,
    lineHeight: 19,
  },
  cardTitle: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  cardTitleIcon: {
    width: 38,
    height: 38,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: palette.accentBorder,
    backgroundColor: palette.accentWash,
    alignItems: "center",
    justifyContent: "center",
  },
  cardSubtitle: {
    marginTop: 1,
  },
  fields: {
    marginTop: spacing.md,
    gap: spacing.sm,
  },
  fieldRow: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  field: {
    flex: 1,
  },
  presets: {
    flexDirection: "row",
    gap: spacing.xs,
    marginTop: spacing.md,
    flexWrap: "wrap",
  },
  preset: {
    borderWidth: 1,
    borderColor: palette.border,
    borderRadius: radii.sm,
    paddingHorizontal: spacing.xs,
    paddingVertical: 5,
  },
  presetActive: {
    backgroundColor: palette.accent,
    borderColor: palette.accent,
  },
  presetText: {
    fontSize: 10,
    letterSpacing: 0.3,
  },
  alert: {
    marginTop: spacing.sm,
  },
  calculate: {
    marginTop: spacing.md,
  },
  resultCard: {
    marginTop: spacing.md,
  },
  resultHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  resultEyebrow: {
    fontSize: 10,
    letterSpacing: 0.9,
  },
  resultValue: {
    marginTop: spacing.xs,
    fontSize: 28,
  },
  resultHint: {
    marginTop: 2,
  },
  resultIcon: {
    width: 46,
    height: 46,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: palette.accentBorder,
    backgroundColor: palette.accentWash,
    alignItems: "center",
    justifyContent: "center",
  },
  resultMetrics: {
    flexDirection: "row",
    marginTop: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: palette.border,
    paddingTop: spacing.md,
  },
  resultMetric: {
    flex: 1,
  },
  resultMetricLabel: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  resultMetricText: {
    fontSize: 10,
    letterSpacing: 0.4,
  },
  resultMetricValue: {
    marginTop: 3,
    fontSize: 12,
  },
  monthlyRate: {
    marginTop: spacing.sm,
    fontSize: 10,
  },
  chartCard: {
    marginTop: spacing.md,
  },
  chartHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  legend: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  legendDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
  },
  legendText: {
    fontSize: 10,
  },
  chart: {
    marginTop: spacing.md,
  },
  chartEmpty: {
    paddingVertical: spacing.xxl,
    textAlign: "center",
  },
  comparison: {
    marginTop: spacing.lg,
  },
  sectionTitle: {
    marginBottom: spacing.sm,
  },
  comparisonGrid: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  comparisonCard: {
    flex: 1,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.surface,
    padding: spacing.sm,
  },
  comparisonLabel: {
    fontSize: 10,
    letterSpacing: 0.5,
  },
  comparisonValue: {
    marginTop: 3,
    fontSize: 11,
  },
  saveHint: {
    marginTop: spacing.xs,
    lineHeight: 18,
  },
  saveField: {
    marginTop: spacing.sm,
  },
  savedSection: {
    marginTop: spacing.xl,
  },
  savedHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.sm,
  },
  savedCount: {
    fontSize: 10,
  },
  savedList: {
    gap: spacing.xs,
  },
  savedItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.surface,
    padding: spacing.sm,
  },
  savedIcon: {
    width: 34,
    height: 34,
    borderRadius: radii.sm,
    backgroundColor: palette.accentWash,
    alignItems: "center",
    justifyContent: "center",
  },
  savedInfo: {
    flex: 1,
  },
  savedName: {
    fontSize: 11,
  },
  savedMeta: {
    fontSize: 10,
    marginTop: 2,
  },
  delete: {
    width: 32,
    height: 32,
    alignItems: "center",
    justifyContent: "center",
  },
});
