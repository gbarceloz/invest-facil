import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { Landmark, Percent, TrendingUp } from "lucide-react-native";
import { Alert } from "@/components/ui/Alert";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Screen } from "@/components/ui/Screen";
import { StackHeader } from "@/components/ui/StackHeader";
import { TextField } from "@/components/ui/TextField";
import { api, ApiError } from "@/services/api/client";
import { palette, spacing } from "@/theme";
import { LabCompletion } from "@/components/learning/LabCompletion";
import type { FixedIncomeProduct, FixedIncomeResult } from "@/types/api";

const products: { value: FixedIncomeProduct; label: string }[] = [
  { value: "CDI", label: "CDI" },
  { value: "SELIC", label: "Selic" },
  { value: "SAVINGS", label: "Poupança" },
  { value: "CDB", label: "CDB" },
  { value: "TREASURY_SELIC", label: "Tesouro Selic" },
  { value: "PREFIXED", label: "Prefixado" },
];

function money(value: number): string {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);
}

export default function FixedIncomeScreen() {
  const router = useRouter();
  const [product, setProduct] = useState<FixedIncomeProduct>("CDI");
  const [initial, setInitial] = useState("1000");
  const [monthly, setMonthly] = useState("200");
  const [months, setMonths] = useState("24");
  const [rate, setRate] = useState("11.0");
  const [percentOfRate, setPercentOfRate] = useState("100");
  const [inflation, setInflation] = useState("4.0");
  const [costs, setCosts] = useState("0");
  const [result, setResult] = useState<FixedIncomeResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function calculate() {
    setLoading(true);
    setError(null);
    try {
      const data = await api.post<FixedIncomeResult>("/api/v1/simulator/fixed-income/calculate", {
        product,
        initialAmount: Number(initial.replace(",", ".")) || 0,
        monthlyContribution: Number(monthly.replace(",", ".")) || 0,
        months: Math.round(Number(months)) || 1,
        annualRatePercent: Number(rate.replace(",", ".")) || 0,
        percentOfRate: product === "CDI" ? Number(percentOfRate.replace(",", ".")) || 100 : 0,
        inflationPercent: Number(inflation.replace(",", ".")) || 0,
        costsAmount: Number(costs.replace(",", ".")) || 0,
      });
      setResult(data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Não foi possível calcular.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Screen>
      <StackHeader title="Renda fixa e CDI" eyebrow="FERRAMENTAS" />
      {error ? <Alert>{error}</Alert> : null}

      <Card style={styles.form}>
        <AppText variant="title">Premissas</AppText>
        <View style={styles.chips}>
          {products.map((item) => (
            <Button key={item.value} label={item.label} size="sm" variant={product === item.value ? "primary" : "secondary"} onPress={() => setProduct(item.value)} />
          ))}
        </View>
        <View style={styles.two}>
          <TextField label="Valor inicial" value={initial} onChangeText={setInitial} keyboardType="decimal-pad" containerStyle={styles.flex} />
          <TextField label="Aporte mensal" value={monthly} onChangeText={setMonthly} keyboardType="decimal-pad" containerStyle={styles.flex} />
        </View>
        <View style={styles.two}>
          <TextField label="Prazo (meses)" value={months} onChangeText={setMonths} keyboardType="number-pad" containerStyle={styles.flex} />
          <TextField label="Taxa anual (%)" value={rate} onChangeText={setRate} keyboardType="decimal-pad" containerStyle={styles.flex} />
        </View>
        <View style={styles.two}>
          {product === "CDI" ? <TextField label="% do CDI" value={percentOfRate} onChangeText={setPercentOfRate} keyboardType="decimal-pad" containerStyle={styles.flex} /> : null}
          <TextField label="Inflação (%)" value={inflation} onChangeText={setInflation} keyboardType="decimal-pad" containerStyle={styles.flex} />
        </View>
        <TextField label="Custos totais (R$)" value={costs} onChangeText={setCosts} keyboardType="decimal-pad" />
        <Button label="Calcular cenário" onPress={() => void calculate()} loading={loading} fullWidth leftIcon={<Landmark size={15} color={palette.black} />} />
      </Card>

      {result ? (
        <>
          <Card tone="accent" style={styles.result}>
            <View style={styles.resultHeader}>
              <TrendingUp size={18} color={palette.accent} />
              <AppText variant="caption" color={palette.accent}>RESULTADO EDUCATIVO</AppText>
            </View>
            <AppText variant="display" style={styles.value}>{money(result.netAmount)}</AppText>
            <AppText variant="small" color={palette.textSecondary}>líquido estimado · bruto {money(result.grossAmount)}</AppText>
            <AppText variant="caption" color={palette.textMuted}>Aportado {money(result.investedAmount)} · imposto {money(result.taxAmount)} · poder de compra {money(result.realNetAmount)}</AppText>
            <AppText variant="caption" color={palette.textMuted}>{result.effectiveAnnualRate.toFixed(2)}% a.a. efetiva · IR {result.taxRatePercent.toFixed(1)}% + IOF {money(result.iofAmount)}</AppText>
            <AppText variant="caption" color={palette.textMuted}>Prazo efetivo: {result.termDays} dias corridos · {result.productTreatment}</AppText>
          </Card>

          <Card style={styles.assumptions}>
            <View style={styles.resultHeader}>
              <Percent size={16} color={palette.accent} />
              <AppText variant="title">Premissas</AppText>
            </View>
            {result.assumptions.map((item) => (
              <AppText key={item} variant="caption" color={palette.textSecondary}>• {item}</AppText>
            ))}
            <AppText variant="caption" color={palette.textMuted}>{result.rateSource}</AppText>
            <AppText variant="caption" color={palette.textMuted}>{result.disclaimer}</AppText>
          </Card>
        </>
      ) : null}

      <LabCompletion ready={Boolean(result)} />
      <Button label="Voltar" variant="ghost" onPress={() => router.back()} fullWidth />
    </Screen>
  );
}

const styles = StyleSheet.create({
  form: { gap: spacing.sm },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  two: { flexDirection: "row", gap: spacing.sm },
  flex: { flex: 1 },
  result: { gap: spacing.xxs },
  resultHeader: { flexDirection: "row", alignItems: "center", gap: spacing.xs },
  value: { fontSize: 34, lineHeight: 40 },
  assumptions: { gap: spacing.xxs },
});
