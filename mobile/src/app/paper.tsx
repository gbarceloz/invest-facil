import { useCallback, useEffect, useState } from "react";
import { Alert as NativeAlert, Pressable, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { Briefcase, RefreshCw, ShieldCheck, TrendingDown, TrendingUp, Wallet } from "lucide-react-native";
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
import type { MarketResponse, PaperEquityPoint, PaperPortfolio } from "@/types/api";

function money(value: number): string {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);
}

export default function PaperTradingScreen() {
  const router = useRouter();
  const [portfolios, setPortfolios] = useState<PaperPortfolio[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [market, setMarket] = useState<MarketResponse | null>(null);
  const [name, setName] = useState("Minha carteira fictícia");
  const [initialBalance, setInitialBalance] = useState("10000");
  const [symbol, setSymbol] = useState("BTC");
  const [side, setSide] = useState<"BUY" | "SELL">("BUY");
  const [quantity, setQuantity] = useState("0.001");
  const [fees, setFees] = useState("0");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [practiceReady, setPracticeReady] = useState(false);

  useEffect(() => {
    if (notice?.includes("simulada")) setPracticeReady(true);
  }, [notice]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const selected = portfolios.find((item) => item.id === selectedId) ?? portfolios[0] ?? null;

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [list, quotes] = await Promise.all([
        api.get<PaperPortfolio[]>("/api/v1/paper/portfolios"),
        api.get<MarketResponse>("/api/v1/market/assets").catch(() => null),
      ]);
      setPortfolios(list);
      setMarket(quotes);
      if (quotes?.assets.length && !quotes.assets.some((asset) => asset.symbol === symbol)) {
        setSymbol(quotes.assets[0].symbol);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Não foi possível carregar o paper trading.");
    } finally {
      setLoading(false);
    }
  }, [symbol]);

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function createPortfolio() {
    setSubmitting(true);
    setError(null);
    try {
      const created = await api.post<PaperPortfolio>("/api/v1/paper/portfolios", {
        name,
        initialBalance: Number(initialBalance.replace(",", ".")) || 0,
      });
      setPortfolios((current) => [created, ...current]);
      setSelectedId(created.id);
      setNotice("Carteira fictícia criada.");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Não foi possível criar a carteira.");
    } finally {
      setSubmitting(false);
    }
  }

  async function submitOrder() {
    if (!selected) return;
    setSubmitting(true);
    setError(null);
    setNotice(null);
    try {
      const updated = await api.post<PaperPortfolio>(
        `/api/v1/paper/portfolios/${selected.id}/orders`,
        {
          symbol,
          side,
          quantity: Number(quantity.replace(",", ".")) || 0,
          fees: Number(fees.replace(",", ".")) || 0,
          idempotencyKey: `m10-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`,
        },
      );
      setPortfolios((current) => current.map((item) => (item.id === updated.id ? updated : item)));
      setNotice(`${side === "BUY" ? "Compra" : "Venda"} simulada de ${symbol} registrada.`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Não foi possível registrar a operação.");
    } finally {
      setSubmitting(false);
    }
  }

  function confirmReset() {
    if (!selected) return;
    NativeAlert.alert(
      "Reiniciar simulação?",
      "As posições serão zeradas e o saldo volta ao inicial. O histórico anterior é preservado.",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Reiniciar",
          style: "destructive",
          onPress: () => void resetPortfolio(),
        },
      ],
    );
  }

  async function resetPortfolio() {
    if (!selected) return;
    setSubmitting(true);
    setError(null);
    try {
      const updated = await api.post<PaperPortfolio>(`/api/v1/paper/portfolios/${selected.id}/reset`);
      setPortfolios((current) => current.map((item) => (item.id === updated.id ? updated : item)));
      setNotice("Simulação reiniciada. O histórico de ordens foi preservado.");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Não foi possível reiniciar.");
    } finally {
      setSubmitting(false);
    }
  }

  const quote = market?.assets.find((asset) => asset.symbol === symbol) ?? null;

  return (
    <Screen scroll>
      <StackHeader title="Paper trading" eyebrow="LABORATÓRIO" />
      {error ? <Alert>{error}</Alert> : null}
      {notice ? <Alert tone="success">{notice}</Alert> : null}

      {!loading && portfolios.length === 0 ? (
        <Card style={styles.form}>
          <View style={styles.row}>
            <Briefcase size={18} color={palette.accent} />
            <AppText variant="title">Primeira carteira fictícia</AppText>
          </View>
          <AppText variant="small" color={palette.textSecondary}>
            O saldo não é dinheiro real, não rende e não pode ser sacado. Você pode reiniciar a
            simulação quando quiser.
          </AppText>
          <TextField label="Nome da carteira" value={name} onChangeText={setName} />
          <TextField label="Saldo inicial fictício (R$)" value={initialBalance} onChangeText={setInitialBalance} keyboardType="decimal-pad" />
          <Button label="Criar carteira" onPress={() => void createPortfolio()} loading={submitting} fullWidth leftIcon={<Wallet size={15} color={palette.black} />} />
        </Card>
      ) : selected ? (
        <>
          <View style={styles.selectorRow}>
            <View style={styles.row}>
              <Briefcase size={16} color={palette.accent} />
              <AppText variant="title">{selected.name}</AppText>
            </View>
            <Pressable onPress={() => void load()} style={styles.iconButton} accessibilityLabel="Atualizar cotações">
              <RefreshCw size={15} color={palette.textSecondary} />
            </Pressable>
          </View>

          <View style={[styles.statusPill, selected.priceStatus === "FRESH" ? styles.statusFresh : styles.statusStale]}>
            <AppText variant="caption" color={selected.priceStatus === "FRESH" ? palette.success : palette.accent}>
              {selected.priceStatus === "FRESH" ? "COTAÇÕES ATUALIZADAS" : "COTAÇÕES INDISPONÍVEIS"}
            </AppText>
          </View>

          <Card tone="accent" style={styles.summary}>
            <AppText variant="caption" color={palette.textMuted}>PATRIMÔNIO FICTÍCIO</AppText>
            <AppText variant="display">{money(selected.totalEquity)}</AppText>
            <View style={styles.row}>
              {selected.totalPnl >= 0 ? <TrendingUp size={14} color={palette.success} /> : <TrendingDown size={14} color={palette.danger} />}
              <AppText variant="small" color={selected.totalPnl >= 0 ? palette.success : palette.danger}>
                {money(selected.totalPnl)} ({selected.totalPnlPercent.toFixed(2)}%)
              </AppText>
            </View>
            <AppText variant="caption" color={palette.textSecondary}>
              Saldo {money(selected.cashBalance)} · investido {money(selected.marketValue)} · custo {money(selected.investedValue)}
            </AppText>
          </Card>

          <Card style={styles.chartCard}>
            <AppText variant="title">Evolução do patrimônio</AppText>
            <EquityBars points={selected.equitySeries} />
            <AppText variant="caption" color={palette.textMuted}>{selected.equityBasis}</AppText>
          </Card>

          <Card style={styles.form}>
            <AppText variant="title">Posições</AppText>
            {selected.positions.length === 0 ? (
              <AppText variant="small" color={palette.textMuted}>Nenhuma posição ainda. Simule a primeira compra abaixo.</AppText>
            ) : (
              selected.positions.map((position) => (
                <View key={position.symbol} style={styles.positionRow}>
                  <View style={styles.positionName}>
                    <AppText variant="body">{position.symbol}</AppText>
                    <AppText variant="caption" color={palette.textMuted}>{position.quantity} un. · PM {money(position.avgPrice)}</AppText>
                  </View>
                  <View style={styles.positionValues}>
                    <AppText variant="body">{money(position.marketValue)}</AppText>
                    <AppText variant="caption" color={(position.unrealizedPnl ?? 0) >= 0 ? palette.success : palette.danger}>
                      {position.unrealizedPnl === null ? "sem cotação" : money(position.unrealizedPnl)}
                    </AppText>
                  </View>
                </View>
              ))
            )}
          </Card>

          <Card style={styles.form}>
            <AppText variant="title">Nova operação simulada</AppText>
            <View style={styles.chips}>
              {(["BUY", "SELL"] as const).map((value) => (
                <Button
                  key={value}
                  label={value === "BUY" ? "Comprar" : "Vender"}
                  size="sm"
                  variant={side === value ? "primary" : "secondary"}
                  onPress={() => setSide(value)}
                />
              ))}
            </View>
            <View style={styles.chips}>
              {(market?.assets ?? []).map((asset) => (
                <Button
                  key={asset.symbol}
                  label={asset.symbol}
                  size="sm"
                  variant={symbol === asset.symbol ? "primary" : "secondary"}
                  onPress={() => setSymbol(asset.symbol)}
                />
              ))}
            </View>
            {quote ? (
              <AppText variant="caption" color={palette.textMuted}>
                {money(quote.priceBrl)} · {quote.change24hPercent.toFixed(2)}% em 24h · {quote.source}
              </AppText>
            ) : null}
            <View style={styles.two}>
              <TextField label="Quantidade" value={quantity} onChangeText={setQuantity} keyboardType="decimal-pad" containerStyle={styles.flex} />
              <TextField label="Custos (R$)" value={fees} onChangeText={setFees} keyboardType="decimal-pad" containerStyle={styles.flex} />
            </View>
            {quote ? (
              <AppText variant="caption" color={palette.textSecondary}>
                Estimativa: {money(quote.priceBrl * (Number(quantity.replace(",", ".")) || 0))} + custos
              </AppText>
            ) : null}
            <Button
              label={`Confirmar ${side === "BUY" ? "compra" : "venda"} fictícia`}
              onPress={() => void submitOrder()}
              loading={submitting}
              disabled={market?.status !== "FRESH"}
              fullWidth
            />
            {market?.status !== "FRESH" ? (
              <AppText variant="caption" color={palette.accent}>
                Cotação indisponível: a operação fica bloqueada para não usar preço desatualizado.
              </AppText>
            ) : null}
          </Card>

          <Card style={styles.form}>
            <View style={styles.row}>
              <ShieldCheck size={16} color={palette.accent} />
              <AppText variant="title">Operações recentes</AppText>
            </View>
            {selected.recentOrders.length === 0 ? (
              <AppText variant="small" color={palette.textMuted}>Sem operações registradas.</AppText>
            ) : (
              selected.recentOrders.slice(0, 10).map((order) => (
                <View key={order.id} style={styles.orderRow}>
                  <View>
                    <AppText variant="caption" color={order.side === "BUY" ? palette.success : palette.danger}>
                      {order.side === "BUY" ? "COMPRA" : "VENDA"} · {order.symbol}
                    </AppText>
                    <AppText variant="caption" color={palette.textMuted}>
                      {order.quantity} @ {money(order.price)} · {new Date(order.priceAt).toLocaleString("pt-BR")}
                    </AppText>
                  </View>
                  <AppText variant="caption" color={palette.textMuted}>{order.priceSource}</AppText>
                </View>
              ))
            )}
          </Card>

          <Card style={styles.form}>
            <AppText variant="title">Aprenda com a simulação</AppText>
            {[
              "Preço médio é o custo total dividido pela quantidade; ele não muda quando a cotação oscila.",
              "Resultado realizado só existe após a venda; o não realizado varia com o mercado.",
              "Concentrar em um ativo aumenta o risco específico; diversificar não elimina o risco de mercado.",
              "Rentabilidade passada não garante retorno futuro; volatilidade é a variação do preço.",
              "Liquidez importa: pode não haver comprador no preço esperado.",
            ].map((item) => (
              <AppText key={item} variant="caption" color={palette.textSecondary}>• {item}</AppText>
            ))}
            <AppText variant="caption" color={palette.accent}>
              Tudo aqui é fictício. A Invest Fácil não executa ordens reais, não custodia valores e
              não recomenda ativos.
            </AppText>
          </Card>

          <Button label="Reiniciar simulação" variant="ghost" onPress={confirmReset} fullWidth />
        </>
      ) : null}

      <LabCompletion ready={practiceReady} />
      <Button label="Voltar" variant="ghost" onPress={() => router.back()} fullWidth />
    </Screen>
  );
}

function EquityBars({ points }: { points: PaperEquityPoint[] }) {
  if (points.length < 2) {
    return (
      <AppText variant="caption" color={palette.textMuted}>
        A evolução aparece depois da primeira operação simulada.
      </AppText>
    );
  }
  const values = points.map((point) => point.equity);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  return (
    <View style={styles.chart}>
      {values.map((value, index) => (
        <View
          key={`${index}-${value}`}
          style={[
            styles.bar,
            { height: 8 + ((value - min) / range) * 56 },
            value >= points[0].equity ? styles.barUp : styles.barDown,
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  selectorRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.xs },
  iconButton: { padding: spacing.xs },
  statusPill: { alignSelf: "flex-start", borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  statusFresh: { backgroundColor: "rgba(34,197,94,0.10)" },
  statusStale: { backgroundColor: "rgba(245,158,11,0.12)" },
  summary: { gap: spacing.xxs },
  chartCard: { gap: spacing.xs },
  chart: { flexDirection: "row", alignItems: "flex-end", gap: 2, height: 70 },
  bar: { flex: 1, borderRadius: 2, minHeight: 6 },
  barUp: { backgroundColor: palette.success },
  barDown: { backgroundColor: palette.danger },
  form: { gap: spacing.sm },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  two: { flexDirection: "row", gap: spacing.sm },
  flex: { flex: 1 },
  positionRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: spacing.xs, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: palette.border },
  positionName: { gap: 2 },
  positionValues: { alignItems: "flex-end", gap: 2 },
  orderRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: spacing.xs, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: palette.border },
});
