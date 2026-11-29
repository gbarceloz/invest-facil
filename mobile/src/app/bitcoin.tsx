import { useMemo, useState } from "react";
import { Pressable, StyleSheet, useWindowDimensions, View } from "react-native";
import { Bitcoin, TrendingDown, TrendingUp } from "lucide-react-native";
import { Circle, Defs, LinearGradient, Path, Stop, Svg } from "react-native-svg";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Disclaimer } from "@/components/ui/Disclaimer";
import { ErrorState } from "@/components/ui/ErrorState";
import { Screen } from "@/components/ui/Screen";
import { Skeleton } from "@/components/ui/Skeleton";
import { StackHeader } from "@/components/ui/StackHeader";
import { useBitcoinMarket } from "@/features/dashboard/queries";
import { compactUsd, money, relativeTime, signedPercent, usd } from "@/utils/format";
import { layout, palette, radii, spacing } from "@/theme";
import type { BitcoinPoint } from "@/types/api";

type Period = "24h" | "7d";

export default function BitcoinScreen() {
  const { width } = useWindowDimensions();
  const marketQuery = useBitcoinMarket();
  const market = marketQuery.data;
  const [period, setPeriod] = useState<Period>("24h");

  const points = period === "24h" ? market?.chart24h ?? [] : market?.chart7d ?? [];
  const chartWidth = Math.min(width - layout.screenPadding * 2 - spacing.md * 2, 520);
  const chartHeight = 178;
  const positive = (market?.change24hPercent ?? 0) >= 0;
  const accent = positive ? palette.success : palette.danger;
  const chart = useMemo(
    () => buildChart(points, chartWidth, chartHeight),
    [points, chartWidth],
  );

  if (marketQuery.isLoading && !market) {
    return (
      <Screen>
        <StackHeader title="Bitcoin" eyebrow="Mercado" />
        <Skeleton width="100%" height={180} radius={radii.lg} />
        <Skeleton width="100%" height={280} radius={radii.lg} style={{ marginTop: spacing.md }} />
      </Screen>
    );
  }

  if (marketQuery.isError && !market) {
    return (
      <Screen>
        <StackHeader title="Bitcoin" eyebrow="Mercado" />
        <ErrorState
          title="Mercado indisponível"
          message="Não foi possível carregar os dados de Bitcoin agora. Tente novamente."
          onRetry={() => void marketQuery.refetch()}
        />
      </Screen>
    );
  }

  if (!market || market.status === "UNAVAILABLE") {
    return (
      <Screen>
        <StackHeader title="Bitcoin" eyebrow="Mercado" />
        <Card>
          <AppText variant="h2">Dados indisponíveis agora</AppText>
          <AppText variant="small" color={palette.textSecondary} style={styles.unavailableText}>
            A cotação é informativa e pode ficar temporariamente indisponível. O conteúdo
            educativo continua acessível na trilha Bitcoin.
          </AppText>
          <Button
            label="Tentar novamente"
            variant="secondary"
            onPress={() => void marketQuery.refetch()}
            style={styles.retry}
          />
        </Card>
      </Screen>
    );
  }

  return (
    <Screen refreshing={marketQuery.isRefetching} onRefresh={() => void marketQuery.refetch()}>
      <StackHeader title="Bitcoin" eyebrow="Mercado" />

      <Card tone="accent">
        <View style={styles.assetRow}>
          <View style={styles.asset}>
            <View style={styles.assetIcon}>
              <Bitcoin size={20} color={palette.accent} />
            </View>
            <View>
              <AppText variant="caption" color={palette.textMuted} style={styles.assetLabel}>
                Bitcoin
              </AppText>
              <AppText variant="small" color={palette.textSecondary}>
                BTC · {market.source}
              </AppText>
            </View>
          </View>
          <View style={styles.status}>
            <View style={[styles.statusDot, { backgroundColor: market.status === "FRESH" ? palette.success : palette.accent }]} />
            <AppText variant="caption" color={palette.textMuted} style={styles.statusText}>
              {market.status === "FRESH" ? "atualizado" : "cache"}
            </AppText>
          </View>
        </View>

        <AppText variant="numeric" style={styles.price}>
          {market.priceUsd != null ? usd(market.priceUsd) : "—"}
        </AppText>
        <View style={styles.priceRow}>
          <AppText variant="small" color={palette.textMuted}>
            {market.priceBrl != null ? money(market.priceBrl) : "BRL indisponível"}
          </AppText>
          <View
            style={[
              styles.change,
              {
                backgroundColor: positive ? palette.successWash : palette.dangerWash,
                borderColor: positive ? "rgba(52,211,153,0.24)" : "rgba(248,113,113,0.24)",
              },
            ]}
          >
            {positive ? (
              <TrendingUp size={13} color={palette.success} />
            ) : (
              <TrendingDown size={13} color={palette.danger} />
            )}
            <AppText variant="caption" color={positive ? palette.success : palette.danger} style={styles.changeText}>
              {market.change24hPercent != null ? signedPercent(market.change24hPercent) : "—"}
            </AppText>
          </View>
        </View>

        <View style={styles.metrics}>
          <Metric label="capitalização" value={market.marketCapUsd != null ? compactUsd(market.marketCapUsd) : "—"} />
          <Metric label="volume 24h" value={market.volume24hUsd != null ? compactUsd(market.volume24hUsd) : "—"} divider />
        </View>
        <AppText variant="small" color={palette.textFaint} style={styles.updated}>
          Atualizado {relativeTime(market.updatedAt)}
        </AppText>
      </Card>

      <Card style={styles.chartCard}>
        <View style={styles.chartHeader}>
          <View>
            <AppText variant="h2">Preço</AppText>
            <AppText variant="small" color={palette.textMuted} style={styles.chartSubtitle}>
              Dados informativos, sem recomendação
            </AppText>
          </View>
          <View style={styles.periods}>
            {(["24h", "7d"] as const).map((item) => (
              <Pressable
                key={item}
                accessibilityRole="button"
                accessibilityState={{ selected: period === item }}
                onPress={() => setPeriod(item)}
                style={[styles.period, period === item && styles.periodActive]}
              >
                <AppText
                  variant="caption"
                  color={period === item ? palette.black : palette.textMuted}
                  style={styles.periodText}
                >
                  {item}
                </AppText>
              </Pressable>
            ))}
          </View>
        </View>

        {chart ? (
          <View style={styles.chartWrap}>
            <Svg width={chartWidth} height={chartHeight}>
              <Defs>
                <LinearGradient id="btcArea" x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0" stopColor={accent} stopOpacity={0.28} />
                  <Stop offset="1" stopColor={accent} stopOpacity={0} />
                </LinearGradient>
              </Defs>
              <Path d={chart.area} fill="url(#btcArea)" />
              <Path
                d={chart.line}
                fill="none"
                stroke={accent}
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <Circle cx={chart.last.x} cy={chart.last.y} r={3.5} fill={accent} />
            </Svg>
            <View style={styles.chartLabels}>
              <AppText variant="caption" color={palette.textFaint} style={styles.chartLabel}>
                {chart.firstLabel}
              </AppText>
              <View style={styles.priceLabels}>
                <AppText variant="caption" color={palette.textFaint} style={styles.chartLabel}>
                  máx {usd(chart.max)}
                </AppText>
                <AppText variant="caption" color={palette.textFaint} style={styles.chartLabel}>
                  mín {usd(chart.min)}
                </AppText>
              </View>
              <AppText variant="caption" color={palette.textFaint} style={styles.chartLabel}>
                {chart.lastLabel}
              </AppText>
            </View>
          </View>
        ) : (
          <View style={styles.chartEmpty}>
            <AppText variant="small" color={palette.textMuted} align="center">
              Série histórica indisponível para este período.
            </AppText>
          </View>
        )}
      </Card>

      <Disclaimer text={market.disclaimer} />
    </Screen>
  );
}

function Metric({ label, value, divider = false }: { label: string; value: string; divider?: boolean }) {
  return (
    <View style={[styles.metric, divider && styles.metricDivider]}>
      <AppText variant="caption" color={palette.textMuted} style={styles.metricLabel}>
        {label}
      </AppText>
      <AppText variant="title" style={styles.metricValue}>
        {value}
      </AppText>
    </View>
  );
}

function buildChart(points: BitcoinPoint[], width: number, height: number) {
  if (points.length < 2) return null;

  const prices = points.map((point) => point.price).filter((price) => Number.isFinite(price));
  if (prices.length < 2) return null;

  const min = Math.min(...prices);
  const max = Math.max(...prices);
  const range = max - min || 1;
  const padding = 6;
  const innerHeight = height - padding * 2;

  const coords = points.map((point, index) => {
    const x = (index / (points.length - 1)) * width;
    const y = padding + (1 - (point.price - min) / range) * innerHeight;
    return { x, y };
  });

  const line = coords
    .map((point, index) => `${index === 0 ? "M" : "L"} ${point.x.toFixed(2)} ${point.y.toFixed(2)}`)
    .join(" ");
  const area = `${line} L ${width} ${height} L 0 ${height} Z`;
  const firstTime = points[0]?.timestamp;
  const lastTime = points[points.length - 1]?.timestamp;
  const formatTime = (value: number | undefined) =>
    value
      ? new Date(value).toLocaleString("pt-BR", {
          day: "2-digit",
          month: "2-digit",
          hour: "2-digit",
          minute: "2-digit",
        })
      : "—";

  return {
    line,
    area,
    last: coords[coords.length - 1] ?? { x: 0, y: 0 },
    min,
    max,
    firstLabel: formatTime(firstTime),
    lastLabel: formatTime(lastTime),
  };
}

const styles = StyleSheet.create({
  unavailableText: {
    marginTop: spacing.xs,
    lineHeight: 19,
  },
  retry: {
    marginTop: spacing.md,
    alignSelf: "flex-start",
  },
  assetRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  asset: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  assetIcon: {
    width: 44,
    height: 44,
    borderRadius: radii.md,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: palette.accentWash,
    borderWidth: 1,
    borderColor: palette.accentBorder,
  },
  assetLabel: {
    fontSize: 10,
    letterSpacing: 0.8,
  },
  status: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  statusDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
  },
  statusText: {
    fontSize: 10,
    letterSpacing: 0.6,
  },
  price: {
    marginTop: spacing.lg,
    fontSize: 30,
  },
  priceRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  change: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    borderWidth: 1,
    borderRadius: radii.sm,
    paddingHorizontal: spacing.xs,
    paddingVertical: 4,
  },
  changeText: {
    fontSize: 10,
  },
  metrics: {
    flexDirection: "row",
    marginTop: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: palette.border,
    paddingTop: spacing.md,
  },
  metric: {
    flex: 1,
  },
  metricDivider: {
    borderLeftWidth: 1,
    borderLeftColor: palette.border,
    paddingLeft: spacing.md,
  },
  metricLabel: {
    fontSize: 10,
    letterSpacing: 0.8,
  },
  metricValue: {
    marginTop: 3,
    fontSize: 13,
  },
  updated: {
    marginTop: spacing.md,
    fontSize: 10,
  },
  chartCard: {
    marginTop: spacing.md,
  },
  chartHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  chartSubtitle: {
    marginTop: 2,
  },
  periods: {
    flexDirection: "row",
    gap: 3,
  },
  period: {
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: palette.border,
    paddingHorizontal: spacing.xs,
    paddingVertical: 4,
  },
  periodActive: {
    backgroundColor: palette.accent,
    borderColor: palette.accent,
  },
  periodText: {
    fontSize: 10,
    letterSpacing: 0.5,
  },
  chartWrap: {
    marginTop: spacing.lg,
  },
  chartLabels: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
  priceLabels: {
    alignItems: "center",
  },
  chartLabel: {
    fontSize: 10,
    letterSpacing: 0.2,
  },
  chartEmpty: {
    minHeight: 178,
    alignItems: "center",
    justifyContent: "center",
    marginTop: spacing.md,
  },
});
