import { StyleSheet, View } from "react-native";
import { Bitcoin, TrendingDown, TrendingUp } from "lucide-react-native";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { palette, radii, spacing } from "@/theme";
import { compactUsd, money, relativeTime, signedPercent, usd } from "@/utils/format";
import type { BitcoinMarketResponse } from "@/types/api";

interface MarketCardProps {
  market: BitcoinMarketResponse | undefined;
  loading: boolean;
  failed: boolean;
  onRetry?: () => void;
}

export function MarketCard({ market, loading, failed, onRetry }: MarketCardProps) {
  const unavailable = failed || market?.status === "UNAVAILABLE";

  return (
    <Card>
      <View style={styles.header}>
        <View style={styles.headerText}>
          <AppText variant="h2">Mercado agora</AppText>
          <AppText variant="small" color={palette.textMuted} style={styles.subtitle}>
            Bitcoin · dados informativos
          </AppText>
        </View>
        <View style={styles.assetBadge}>
          <Bitcoin size={14} color={palette.accent} />
          <AppText variant="caption" color={palette.textSecondary} style={styles.assetLabel}>
            BTC
          </AppText>
        </View>
      </View>

      {loading ? (
        <View style={styles.loading}>
          <Skeleton width="55%" height={30} />
          <Skeleton width="38%" height={13} />
          <Skeleton width="100%" height={54} radius={radii.sm} style={{ marginTop: spacing.sm }} />
        </View>
      ) : unavailable ? (
        <View style={styles.unavailable}>
          <AppText variant="small" color={palette.textSecondary}>
            Dados de mercado indisponíveis agora. O conteúdo educativo continua disponível.
          </AppText>
          {onRetry ? (
            <Button
              label="Tentar novamente"
              variant="ghost"
              size="sm"
              onPress={onRetry}
              style={styles.retry}
            />
          ) : null}
        </View>
      ) : market ? (
        <>
          <View style={styles.priceRow}>
            <View style={styles.priceBlock}>
              <AppText variant="numeric">
                {market.priceUsd != null ? usd(market.priceUsd) : "—"}
              </AppText>
              <AppText variant="small" color={palette.textMuted} style={styles.brl}>
                {market.priceBrl != null ? money(market.priceBrl) : "BRL indisponível"}
              </AppText>
            </View>
            <ChangeBadge value={market.change24hPercent} />
          </View>

          <View style={styles.metrics}>
            <Metric
              label="capitalização"
              value={market.marketCapUsd != null ? compactUsd(market.marketCapUsd) : "—"}
            />
            <Metric
              label="volume 24h"
              value={market.volume24hUsd != null ? compactUsd(market.volume24hUsd) : "—"}
              divider
            />
          </View>

          <View style={styles.footer}>
            <AppText variant="small" color={palette.textFaint} style={styles.footerText}>
              Atualizado {relativeTime(market.updatedAt)} · {market.source}
            </AppText>
            {market.status === "STALE" ? (
              <AppText variant="caption" color={palette.accent} style={styles.stale}>
                cache
              </AppText>
            ) : null}
          </View>
        </>
      ) : null}
    </Card>
  );
}

function ChangeBadge({ value }: { value: number | null }) {
  if (value == null) {
    return (
      <View style={styles.changeNeutral}>
        <AppText variant="small" color={palette.textMuted}>
          —
        </AppText>
      </View>
    );
  }

  const positive = value >= 0;
  const Icon = positive ? TrendingUp : TrendingDown;
  const color = positive ? palette.success : palette.danger;

  return (
    <View
      style={[
        styles.change,
        {
          backgroundColor: positive ? palette.successWash : palette.dangerWash,
          borderColor: positive ? "rgba(52,211,153,0.24)" : "rgba(248,113,113,0.24)",
        },
      ]}
    >
      <Icon size={14} color={color} />
      <AppText variant="small" color={color} style={styles.changeText}>
        {signedPercent(value)}
      </AppText>
    </View>
  );
}

function Metric({
  label,
  value,
  divider = false,
}: {
  label: string;
  value: string;
  divider?: boolean;
}) {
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

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  headerText: {
    flex: 1,
  },
  subtitle: {
    marginTop: 2,
  },
  assetBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.surfaceMuted,
    borderRadius: radii.sm,
    paddingHorizontal: spacing.xs,
    paddingVertical: 5,
  },
  assetLabel: {
    fontSize: 10,
    letterSpacing: 0.8,
  },
  loading: {
    gap: spacing.xs,
    marginTop: spacing.lg,
  },
  unavailable: {
    marginTop: spacing.lg,
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.surfaceMuted,
    borderRadius: radii.md,
    padding: spacing.sm,
  },
  retry: {
    alignSelf: "flex-start",
    marginTop: spacing.xs,
    paddingHorizontal: 0,
  },
  priceRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: spacing.sm,
    marginTop: spacing.lg,
  },
  priceBlock: {
    flex: 1,
  },
  brl: {
    marginTop: 2,
  },
  change: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    borderWidth: 1,
    borderRadius: radii.sm,
    paddingHorizontal: spacing.xs,
    paddingVertical: 5,
  },
  changeNeutral: {
    borderRadius: radii.sm,
    backgroundColor: palette.surfaceMuted,
    paddingHorizontal: spacing.xs,
    paddingVertical: 5,
  },
  changeText: {
    fontSize: 11,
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
    letterSpacing: 0.9,
  },
  metricValue: {
    marginTop: 3,
    fontSize: 13,
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.xs,
    marginTop: spacing.md,
  },
  footerText: {
    fontSize: 10,
    flex: 1,
  },
  stale: {
    fontSize: 10,
    letterSpacing: 0.8,
  },
});

