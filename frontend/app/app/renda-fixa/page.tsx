"use client";

import { useState } from "react";
import { Calculator, Landmark, Percent, TrendingUp } from "lucide-react";
import { PageHeader, Stat } from "@/components/page";
import { Alert, Disclaimer } from "@/components/ui";
import { LabCompletion } from "@/components/learning/lab-completion";
import { api, ApiError } from "@/lib/api";
import { money } from "@/lib/format";
import type { FixedIncomeProduct, FixedIncomeResult } from "@/lib/types";

const PRODUCTS: { value: FixedIncomeProduct; label: string; hint: string }[] = [
  { value: "CDI", label: "CDI", hint: "Percentual do CDI informado" },
  { value: "SELIC", label: "Selic", hint: "Taxa Selic de referência" },
  { value: "SAVINGS", label: "Poupança", hint: "Taxa anual informada" },
  { value: "CDB", label: "CDB", hint: "Tributação regressiva estimada" },
  { value: "TREASURY_SELIC", label: "Tesouro Selic", hint: "Tributação regressiva estimada" },
  { value: "PREFIXED", label: "Prefixado", hint: "Taxa fixa informada; marcação a mercado não incluída" },
];

export default function FixedIncomePage() {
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
    <div className="space-y-6">
      <PageHeader
        eyebrow="Ferramentas educativas"
        title="Renda fixa, CDI e Selic"
        description="Compare cenários com premissas explícitas. As taxas são informadas por você; esta ferramenta não busca cotação automática nem representa recomendação."
      />

      {error && <Alert>{error}</Alert>}

      <div className="grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
        <section className="rounded-xl border border-white/[0.07] bg-[#111111] p-5">
          <div className="flex items-center gap-2 text-accent">
            <Calculator className="h-4 w-4" />
            <p className="text-[9px] font-semibold uppercase tracking-[0.16em]">Premissas</p>
          </div>
          <div className="mt-4 space-y-3">
            <label className="block text-[10px] text-neutral-500">
              Produto
              <select
                value={product}
                onChange={(e) => setProduct(e.target.value as FixedIncomeProduct)}
                className="mt-1 w-full rounded-lg border border-white/10 bg-[#0b0b0b] px-3 py-2 text-[12px] text-neutral-100"
              >
                {PRODUCTS.map((item) => (
                  <option key={item.value} value={item.value}>{item.label}</option>
                ))}
              </select>
              <span className="mt-1 block text-[9px] text-neutral-600">
                {PRODUCTS.find((item) => item.value === product)?.hint}
              </span>
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="text-[10px] text-neutral-500">
                Valor inicial (R$)
                <input value={initial} onChange={(e) => setInitial(e.target.value)} inputMode="decimal" className="mt-1 w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-[12px] text-neutral-100" />
              </label>
              <label className="text-[10px] text-neutral-500">
                Aporte mensal (R$)
                <input value={monthly} onChange={(e) => setMonthly(e.target.value)} inputMode="decimal" className="mt-1 w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-[12px] text-neutral-100" />
              </label>
              <label className="text-[10px] text-neutral-500">
                Prazo (meses)
                <input value={months} onChange={(e) => setMonths(e.target.value)} inputMode="numeric" className="mt-1 w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-[12px] text-neutral-100" />
              </label>
              <label className="text-[10px] text-neutral-500">
                Taxa anual (%)
                <input value={rate} onChange={(e) => setRate(e.target.value)} inputMode="decimal" className="mt-1 w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-[12px] text-neutral-100" />
              </label>
              {product === "CDI" && (
                <label className="text-[10px] text-neutral-500">
                  % do CDI
                  <input value={percentOfRate} onChange={(e) => setPercentOfRate(e.target.value)} inputMode="decimal" className="mt-1 w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-[12px] text-neutral-100" />
                </label>
              )}
              <label className="text-[10px] text-neutral-500">
                Inflação anual (%)
                <input value={inflation} onChange={(e) => setInflation(e.target.value)} inputMode="decimal" className="mt-1 w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-[12px] text-neutral-100" />
              </label>
              <label className="text-[10px] text-neutral-500">
                Custos totais (R$)
                <input value={costs} onChange={(e) => setCosts(e.target.value)} inputMode="decimal" className="mt-1 w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-[12px] text-neutral-100" />
              </label>
            </div>
            <button type="button" onClick={() => void calculate()} disabled={loading} className="btn-primary w-full px-4 py-2.5 text-[12px]">
              <Calculator className="h-4 w-4" />
              {loading ? "Calculando..." : "Calcular cenário"}
            </button>
          </div>
        </section>

        <section className="space-y-4">
          {result ? (
            <>
              <div className="grid gap-3 sm:grid-cols-2">
                <Stat label="Total aportado" value={money(result.investedAmount)} icon={<Landmark className="h-4 w-4" />} />
                <Stat label="Valor bruto" value={money(result.grossAmount)} hint={`${result.effectiveAnnualRate.toFixed(2)}% a.a. efetiva`} icon={<TrendingUp className="h-4 w-4" />} />
                <Stat label="Impostos estimados" value={money(result.taxAmount)} hint={`IR ${result.taxRatePercent.toFixed(1)}% + IOF ${money(result.iofAmount)}`} />
                <Stat label="Valor líquido" value={money(result.netAmount)} tone="accent" hint={`Poder de compra: ${money(result.realNetAmount)}`} icon={<Percent className="h-4 w-4" />} />
              </div>
              <div className="rounded-xl border border-white/[0.07] bg-[#111111] p-5">
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-accent">Premissas do resultado</p>
                <ul className="mt-2 space-y-1 text-[10px] leading-5 text-neutral-400">
                  {result.assumptions.map((item) => <li key={item}>• {item}</li>)}
                </ul>
                <p className="mt-3 text-[10px] text-neutral-300">{result.productTreatment}</p>
                <p className="mt-1 text-[10px] text-neutral-500">
                  Prazo efetivo: {result.termDays} dias corridos · IOF {money(result.iofAmount)}
                  {" "}({result.iofRatePercent.toFixed(2)}% do rendimento)
                </p>
                <p className="mt-1 text-[10px] text-neutral-500">{result.rateSource}</p>
                <p className="mt-1 text-[10px] text-neutral-500">{result.disclaimer}</p>
                {result.taxBrackets.length > 0 && (
                  <div className="mt-3 space-y-1 border-t border-white/[0.06] pt-2">
                    <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-neutral-500">Tributos por faixa</p>
                    {result.taxBrackets.map((bracket) => (
                      <p key={bracket.label} className="text-[9px] text-neutral-500">
                        {bracket.label}: {bracket.ratePercent.toFixed(2)}% sobre {money(bracket.yieldAmount)} = {money(bracket.taxAmount)}
                      </p>
                    ))}
                  </div>
                )}
              </div>
              <div className="overflow-hidden rounded-xl border border-white/[0.07] bg-[#111111]">
                <table className="w-full text-left text-[10px]">
                  <thead className="border-b border-white/[0.07] text-neutral-500">
                    <tr><th className="p-3">Mês</th><th>Aportado</th><th>Bruto</th><th>Líquido</th></tr>
                  </thead>
                  <tbody>
                    {result.series.filter((point) => point.month === 0 || point.month % 12 === 0 || point.month === result.series.length - 1).map((point) => (
                      <tr key={point.month} className="border-b border-white/[0.04] text-neutral-300">
                        <td className="p-3">{point.month}</td>
                        <td>{money(point.invested)}</td>
                        <td>{money(point.grossBalance)}</td>
                        <td>{money(point.netBalance)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <div className="flex h-full min-h-64 flex-col items-center justify-center rounded-xl border border-white/[0.07] bg-[#111111] p-8 text-center">
              <Landmark className="h-8 w-8 text-accent" />
              <p className="mt-3 text-[15px] font-medium text-neutral-100">Preencha as premissas</p>
              <p className="mt-1 max-w-sm text-[11px] leading-5 text-neutral-500">
                A simulação educativa mostra juros, tributos estimados e poder de compra — sem prometer rentabilidade.
              </p>
            </div>
          )}
        </section>
      </div>

      <LabCompletion ready={Boolean(result)} />
      <Disclaimer text="Ferramenta educativa com taxas informadas pelo usuário. Não há cotação automática, recomendação, oferta ou garantia de retorno. Regras tributárias e custos variam por produto e instituição." />
    </div>
  );
}
