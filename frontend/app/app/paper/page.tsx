"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Briefcase,
  CircleDollarSign,
  RefreshCw,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { PageHeader, Stat } from "@/components/page";
import { Alert, Disclaimer } from "@/components/ui";
import { LabCompletion } from "@/components/learning/lab-completion";
import { api, ApiError } from "@/lib/api";
import { money } from "@/lib/format";
import type { MarketResponse, PaperEquityPoint, PaperPortfolio, PaperPosition } from "@/lib/types";

type Side = "BUY" | "SELL";

function pnlClass(value: number) {
  return value > 0 ? "text-emerald-400" : value < 0 ? "text-red-400" : "text-neutral-300";
}

export default function PaperTradingPage() {
  const [portfolios, setPortfolios] = useState<PaperPortfolio[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [market, setMarket] = useState<MarketResponse | null>(null);
  const [name, setName] = useState("Minha carteira fictícia");
  const [initialBalance, setInitialBalance] = useState("10000");
  const [symbol, setSymbol] = useState("BTC");
  const [side, setSide] = useState<Side>("BUY");
  const [quantity, setQuantity] = useState("0.001");
  const [fees, setFees] = useState("0");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [practiceReady, setPracticeReady] = useState(false);

  const selected = useMemo(
    () => portfolios.find((item) => item.id === selectedId) ?? portfolios[0] ?? null,
    [portfolios, selectedId],
  );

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
          idempotencyKey: crypto.randomUUID(),
        },
      );
      setPortfolios((current) => current.map((item) => (item.id === updated.id ? updated : item)));
      setNotice(
        `${side === "BUY" ? "Compra" : "Venda"} simulada de ${symbol} registrada com preço de referência.`,
      );
      setPracticeReady(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Não foi possível registrar a operação.");
    } finally {
      setSubmitting(false);
    }
  }

  async function resetPortfolio() {
    if (!selected) return;
    if (!window.confirm("Reiniciar a simulação? As posições serão zeradas e o saldo volta ao inicial. O histórico anterior é preservado.")) {
      return;
    }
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
    <div className="space-y-6">
      <PageHeader
        eyebrow="Laboratório de investimentos"
        title="Paper trading"
        description="Compre e venda ativos com dinheiro fictício. O preço usado vem de uma fonte identificada e fica registrado com data e hora — nada aqui é uma ordem real."
      />

      {error && <Alert>{error}</Alert>}
      {notice && (
        <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/[0.06] px-4 py-3 text-[11px] text-emerald-300">
          {notice}
        </div>
      )}

      {!loading && portfolios.length === 0 ? (
        <section className="mx-auto max-w-xl rounded-xl border border-white/[0.07] bg-[#111111] p-6">
          <div className="flex items-center gap-2 text-accent">
            <Briefcase className="h-4 w-4" />
            <p className="text-[9px] font-semibold uppercase tracking-[0.16em]">Primeira carteira</p>
          </div>
          <h2 className="mt-3 text-[18px] font-medium text-neutral-100">Comece com saldo fictício</h2>
          <p className="mt-1 text-[11px] leading-5 text-neutral-500">
            O saldo não é dinheiro real, não rende e não pode ser sacado. Você pode reiniciar a
            simulação quando quiser.
          </p>
          <label className="mt-5 block text-[10px] text-neutral-500">
            Nome da carteira
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              className="mt-1 w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-[12px] text-neutral-100"
            />
          </label>
          <label className="mt-3 block text-[10px] text-neutral-500">
            Saldo inicial fictício (R$)
            <input
              value={initialBalance}
              onChange={(event) => setInitialBalance(event.target.value)}
              inputMode="decimal"
              className="mt-1 w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-[12px] text-neutral-100"
            />
          </label>
          <button
            type="button"
            onClick={() => void createPortfolio()}
            disabled={submitting}
            className="btn-primary mt-4 w-full px-4 py-2.5 text-[12px]"
          >
            <Wallet className="h-4 w-4" />
            {submitting ? "Criando..." : "Criar carteira fictícia"}
          </button>
        </section>
      ) : (
        <div className="grid gap-4 xl:grid-cols-[1.15fr_0.85fr]">
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/[0.07] bg-[#111111] p-4">
              <div className="flex items-center gap-2">
                <Briefcase className="h-4 w-4 text-accent" />
                <select
                  value={selected?.id ?? ""}
                  onChange={(event) => setSelectedId(event.target.value)}
                  className="rounded-lg border border-white/10 bg-[#0b0b0b] px-3 py-2 text-[12px] text-neutral-100"
                >
                  {portfolios.map((item) => (
                    <option key={item.id} value={item.id}>{item.name}</option>
                  ))}
                </select>
              </div>
              <div className="flex items-center gap-2">
                <span className={`rounded-full px-2 py-1 text-[9px] font-semibold uppercase tracking-[0.12em] ${
                  selected?.priceStatus === "FRESH"
                    ? "bg-emerald-500/10 text-emerald-400"
                    : "bg-amber-500/10 text-amber-400"
                }`}>
                  {selected?.priceStatus === "FRESH" ? "Cotações atualizadas" : "Cotações desatualizadas"}
                </span>
                <button
                  type="button"
                  onClick={() => void load()}
                  className="rounded-lg border border-white/10 p-2 text-neutral-400 hover:text-neutral-100"
                  title="Atualizar"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => void resetPortfolio()}
                  className="rounded-lg border border-white/10 px-3 py-2 text-[10px] text-neutral-400 hover:text-red-300"
                >
                  Reiniciar
                </button>
              </div>
            </div>

            {selected && (
              <>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Stat label="Patrimônio fictício" value={money(selected.totalEquity)} icon={<CircleDollarSign className="h-4 w-4" />} tone="accent" />
                  <Stat label="Saldo disponível" value={money(selected.cashBalance)} icon={<Wallet className="h-4 w-4" />} />
                  <Stat label="Investido a mercado" value={money(selected.marketValue)} hint={`Custo: ${money(selected.investedValue)}`} />
                  <Stat
                    label="Resultado"
                    value={money(selected.totalPnl)}
                    hint={`${selected.totalPnlPercent.toFixed(2)}% sobre o saldo inicial`}
                    tone={selected.totalPnl >= 0 ? "accent" : "default"}
                    icon={selected.totalPnl >= 0 ? <ArrowUpRight className="h-4 w-4" /> : <ArrowDownRight className="h-4 w-4" />}
                  />
                </div>

                <div className="rounded-xl border border-white/[0.07] bg-[#111111] p-4">
                  <div className="flex items-center justify-between">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-300">Evolução do patrimônio</p>
                    <span className="text-[9px] text-neutral-600">{selected.equitySeries.length} ponto(s)</span>
                  </div>
                  <EquityChart points={selected.equitySeries} />
                  <p className="mt-2 text-[9px] leading-4 text-neutral-600">{selected.equityBasis}</p>
                </div>

                <div className="overflow-hidden rounded-xl border border-white/[0.07] bg-[#111111]">
                  <div className="flex items-center justify-between border-b border-white/[0.07] p-4">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-300">Posições</p>
                    <span className="text-[9px] text-neutral-600">{selected.positions.length} ativo(s)</span>
                  </div>
                  {selected.positions.length === 0 ? (
                    <p className="p-6 text-center text-[11px] text-neutral-500">
                      Nenhuma posição ainda. Use o formulário ao lado para simular a primeira compra.
                    </p>
                  ) : (
                    <table className="w-full text-left text-[10px]">
                      <thead className="text-neutral-500">
                        <tr><th className="p-3">Ativo</th><th>Qtd.</th><th>Preço médio</th><th>Atual</th><th>Resultado</th></tr>
                      </thead>
                      <tbody>
                        {selected.positions.map((position) => (
                          <PositionRow key={position.symbol} position={position} />
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>

                <div className="overflow-hidden rounded-xl border border-white/[0.07] bg-[#111111]">
                  <div className="border-b border-white/[0.07] p-4">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-300">Operações recentes</p>
                  </div>
                  {selected.recentOrders.length === 0 ? (
                    <p className="p-6 text-center text-[11px] text-neutral-500">Sem operações registradas.</p>
                  ) : (
                    <div className="divide-y divide-white/[0.04]">
                      {selected.recentOrders.slice(0, 12).map((order) => (
                        <div key={order.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-[10px]">
                          <div className="flex items-center gap-2">
                            <span className={`rounded px-1.5 py-0.5 text-[8px] font-bold ${order.side === "BUY" ? "bg-emerald-500/10 text-emerald-400" : "bg-red-500/10 text-red-400"}`}>
                              {order.side === "BUY" ? "COMPRA" : "VENDA"}
                            </span>
                            <span className="text-neutral-200">{order.symbol}</span>
                            <span className="text-neutral-500">{order.quantity} @ {money(order.price)}</span>
                          </div>
                          <div className="flex items-center gap-3 text-neutral-500">
                            <span>{order.priceSource}</span>
                            <span>{new Date(order.priceAt).toLocaleString("pt-BR")}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </section>

          <section className="space-y-4">
            <div className="rounded-xl border border-white/[0.07] bg-[#111111] p-5">
              <div className="flex items-center gap-2 text-accent">
                <CircleDollarSign className="h-4 w-4" />
                <p className="text-[9px] font-semibold uppercase tracking-[0.16em]">Nova operação simulada</p>
              </div>
              <div className="mt-4 flex gap-2">
                {(["BUY", "SELL"] as Side[]).map((value) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setSide(value)}
                    className={`flex-1 rounded-lg border px-3 py-2 text-[11px] font-medium ${
                      side === value
                        ? value === "BUY"
                          ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                          : "border-red-500/40 bg-red-500/10 text-red-300"
                        : "border-white/10 text-neutral-500"
                    }`}
                  >
                    {value === "BUY" ? "Comprar" : "Vender"}
                  </button>
                ))}
              </div>
              <label className="mt-3 block text-[10px] text-neutral-500">
                Ativo
                <select
                  value={symbol}
                  onChange={(event) => setSymbol(event.target.value)}
                  className="mt-1 w-full rounded-lg border border-white/10 bg-[#0b0b0b] px-3 py-2 text-[12px] text-neutral-100"
                >
                  {(market?.assets ?? []).map((asset) => (
                    <option key={asset.symbol} value={asset.symbol}>{asset.name} ({asset.symbol})</option>
                  ))}
                </select>
                {quote && (
                  <span className="mt-1 block text-[9px] text-neutral-600">
                    {money(quote.priceBrl)} · {quote.change24hPercent.toFixed(2)}% em 24h · {quote.source}
                  </span>
                )}
              </label>
              <div className="mt-3 grid grid-cols-2 gap-3">
                <label className="text-[10px] text-neutral-500">
                  Quantidade
                  <input value={quantity} onChange={(event) => setQuantity(event.target.value)} inputMode="decimal" className="mt-1 w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-[12px] text-neutral-100" />
                </label>
                <label className="text-[10px] text-neutral-500">
                  Custos simulados (R$)
                  <input value={fees} onChange={(event) => setFees(event.target.value)} inputMode="decimal" className="mt-1 w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-[12px] text-neutral-100" />
                </label>
              </div>
              {quote && (
                <p className="mt-2 text-[9px] text-neutral-500">
                  Ordem estimada: {money(quote.priceBrl * (Number(quantity.replace(",", ".")) || 0))} + custos
                </p>
              )}
              <button
                type="button"
                onClick={() => void submitOrder()}
                disabled={submitting || !selected || market?.status !== "FRESH"}
                className="btn-primary mt-4 w-full px-4 py-2.5 text-[12px]"
              >
                {submitting ? "Registrando..." : `Confirmar ${side === "BUY" ? "compra" : "venda"} fictícia`}
              </button>
              {market?.status !== "FRESH" && (
                <p className="mt-2 text-[9px] text-amber-400">
                  A cotação não está atualizada. A operação fica bloqueada para não usar preço velho como se fosse atual.
                </p>
              )}
              {selected?.priceUpdatedAt && (
                <p className="mt-2 text-[9px] text-neutral-600">
                  Cotação de {new Date(selected.priceUpdatedAt).toLocaleString("pt-BR")}.
                </p>
              )}
            </div>

            <div className="rounded-xl border border-white/[0.07] bg-[#111111] p-5">
              <div className="flex items-center gap-2 text-accent">
                <ShieldCheck className="h-4 w-4" />
                <p className="text-[9px] font-semibold uppercase tracking-[0.16em]">Aprenda com a simulação</p>
              </div>
              <ul className="mt-2 space-y-2 text-[10px] leading-5 text-neutral-400">
                <li>• Preço médio é o custo total dividido pela quantidade; ele não muda quando o preço de mercado sobe ou desce.</li>
                <li>• Resultado realizado só existe depois da venda; o não realizado oscila com a cotação.</li>
                <li>• Concentrar tudo em um ativo aumenta o risco específico. Diversificar não elimina o risco de mercado.</li>
                <li>• Rentabilidade passada não garante rentabilidade futura. Volatilidade é a variação do preço ao longo do tempo.</li>
                <li>• Liquidez importa: um ativo pode não ter comprador no preço que você espera.</li>
              </ul>
            </div>

            <div className="flex items-start gap-2 rounded-xl border border-amber-500/20 bg-amber-500/[0.06] p-4 text-[10px] leading-5 text-amber-300">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>Tudo aqui é fictício: saldo, patrimônio, ordens e resultados. A Invest Fácil não executa ordens reais, não custodia valores e não recomenda ativos.</span>
            </div>
          </section>
        </div>
      )}

      <LabCompletion ready={practiceReady} />
      <Disclaimer text="Paper trading educativo. Cotações podem estar atrasadas ou indisponíveis; operações são bloqueadas quando a fonte não está atualizada. Não há recomendação individual de compra ou venda." />
    </div>
  );
}


function EquityChart({ points }: { points: PaperEquityPoint[] }) {
  if (points.length < 2) {
    return (
      <p className="mt-4 rounded-lg border border-dashed border-white/10 px-3 py-6 text-center text-[10px] text-neutral-600">
        A evolução aparece depois da primeira operação simulada.
      </p>
    );
  }
  const values = points.map((point) => point.equity);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const coords = values
    .map((value, index) => {
      const x = (index / (values.length - 1)) * 300;
      const y = 72 - ((value - min) / range) * 60;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
  return (
    <svg viewBox="0 0 300 80" className="mt-3 h-20 w-full text-accent" role="img" aria-label="Evolução do patrimônio fictício">
      <line x1="0" y1="72" x2="300" y2="72" stroke="currentColor" strokeOpacity="0.15" />
      <polyline points={coords} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
  );
}

function PositionRow({ position }: { position: PaperPosition }) {
  return (
    <tr className="border-t border-white/[0.04] text-neutral-300">
      <td className="p-3">
        <p className="text-neutral-200">{position.symbol}</p>
        <p className="text-[9px] text-neutral-600">{position.name}</p>
      </td>
      <td>{position.quantity}</td>
      <td>{money(position.avgPrice)}</td>
      <td>{position.currentPrice === null ? "n/d" : money(position.currentPrice)}</td>
      <td className={pnlClass(position.unrealizedPnl ?? 0)}>
        {position.unrealizedPnl === null ? "sem cotação" : money(position.unrealizedPnl)}
        {position.changePercent !== null && (
          <span className="ml-1 text-[9px] opacity-70">({position.changePercent.toFixed(2)}%)</span>
        )}
      </td>
    </tr>
  );
}
