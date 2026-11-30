"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, CheckCircle2, Loader2, Plus, Trash2 } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import { money } from "@/lib/format";
import type { BudgetItem, BudgetResult, PracticeCompleteResult } from "@/lib/types";
import { Alert, Spinner } from "@/components/ui";

const EMPTY: BudgetItem = {
  category: "Moradia",
  kind: "FIXED",
  amount: 0,
  essential: true,
};

export default function BudgetLabPage() {
  const [income, setIncome] = useState("3000");
  const [items, setItems] = useState<BudgetItem[]>([
    { category: "Moradia", kind: "FIXED", amount: 1500, essential: true },
    { category: "Alimentação", kind: "VARIABLE", amount: 600, essential: true },
    { category: "Lazer", kind: "VARIABLE", amount: 300, essential: false },
  ]);
  const [result, setResult] = useState<BudgetResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [completion, setCompletion] = useState<PracticeCompleteResult | null>(null);
  const [lessonId, setLessonId] = useState<string | null>(null);
  const [lessonSlug, setLessonSlug] = useState<string | null>(null);
  const [exercise, setExercise] = useState<string | null>(null);

  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    const slug = query.get("lesson");
    setLessonSlug(slug);
    setExercise(query.get("exercise"));
    if (slug) {
      void api
        .get<{ id: string }>(`/api/v1/content/lessons/${slug}`)
        .then((lesson) => setLessonId(lesson.id))
        .catch(() => setLessonId(null));
    }
  }, []);

  const total = useMemo(
    () => items.reduce((sum, item) => sum + (Number.isFinite(item.amount) ? item.amount : 0), 0),
    [items],
  );

  async function evaluate() {
    setBusy(true);
    setError(null);
    try {
      const data = await api.post<BudgetResult>("/api/v1/labs/budget/evaluate", {
        monthlyIncome: Number(income) || 0,
        savingsGoal: 0,
        expenses: items.map((item) => ({ ...item, amount: Number(item.amount) || 0 })),
      });
      setResult(data);
      setCompletion(null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Não foi possível calcular o orçamento.");
    } finally {
      setBusy(false);
    }
  }

  async function complete() {
    if (!lessonId || !exercise || !result) return;
    setBusy(true);
    setError(null);
    try {
      const data = await api.post<PracticeCompleteResult>(
        `/api/v1/learning/lessons/${lessonId}/exercises/${exercise}/complete`,
        { result: "COMPLETED" },
      );
      setCompletion(data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Não foi possível registrar a atividade.");
    } finally {
      setBusy(false);
    }
  }

  function update(index: number, patch: Partial<BudgetItem>) {
    setItems((current) =>
      current.map((item, itemIndex) => (itemIndex === index ? { ...item, ...patch } : item)),
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Link href={lessonSlug ? `/app/aprender/aula/${lessonSlug}` : "/app"} className="inline-flex items-center gap-2 text-[11px] text-neutral-400 hover:text-accent">
        <ArrowLeft className="h-3.5 w-3.5" /> Voltar
      </Link>
      <header>
        <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-accent">
          Laboratório prático
        </p>
        <h1 className="mt-2 text-[30px] font-medium tracking-[-0.04em] text-neutral-100">
          Orçamento mensal
        </h1>
        <p className="mt-2 max-w-2xl text-[12px] leading-6 text-neutral-400">
          Use valores fictícios ou aproximados. O laboratório calcula totais e sugestões educativas;
          nenhum valor é enviado ao seu histórico e nenhuma conta é movimentada.
        </p>
      </header>

      <section className="card p-5 sm:p-6">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-[10px] font-medium text-neutral-400">
            Renda líquida mensal
            <input
              type="number"
              min={0}
              step="0.01"
              value={income}
              onChange={(event) => setIncome(event.target.value)}
              className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-[13px] text-neutral-100 outline-none focus:border-accent/50"
            />
          </label>
          <div className="rounded-lg border border-white/10 bg-black/20 px-3 py-2">
            <p className="text-[9px] uppercase tracking-[0.12em] text-neutral-500">Total de despesas</p>
            <p className="mt-1 text-[16px] font-medium text-neutral-100">{money(total)}</p>
          </div>
        </div>

        <div className="mt-5 space-y-2">
          {items.map((item, index) => (
            <div key={index} className="grid gap-2 rounded-lg border border-white/[0.06] bg-white/[0.02] p-3 sm:grid-cols-[1.1fr_0.8fr_0.8fr_auto_auto] sm:items-end">
              <label className="text-[9px] text-neutral-500">
                Categoria
                <input
                  value={item.category}
                  onChange={(event) => update(index, { category: event.target.value })}
                  className="mt-1 w-full rounded border border-white/10 bg-black/30 px-2 py-1.5 text-[11px] text-neutral-100 outline-none focus:border-accent/50"
                />
              </label>
              <label className="text-[9px] text-neutral-500">
                Tipo
                <select
                  value={item.kind}
                  onChange={(event) => update(index, { kind: event.target.value as BudgetItem["kind"] })}
                  className="mt-1 w-full rounded border border-white/10 bg-black/30 px-2 py-1.5 text-[11px] text-neutral-100 outline-none focus:border-accent/50"
                >
                  <option value="FIXED">Fixa</option>
                  <option value="VARIABLE">Variável</option>
                </select>
              </label>
              <label className="text-[9px] text-neutral-500">
                Valor
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={item.amount}
                  onChange={(event) => update(index, { amount: Number(event.target.value) })}
                  className="mt-1 w-full rounded border border-white/10 bg-black/30 px-2 py-1.5 text-[11px] text-neutral-100 outline-none focus:border-accent/50"
                />
              </label>
              <label className="flex items-center gap-1.5 text-[9px] text-neutral-400">
                <input
                  type="checkbox"
                  checked={item.essential}
                  onChange={(event) => update(index, { essential: event.target.checked })}
                  className="accent-yellow-400"
                />
                Essencial
              </label>
              <button
                type="button"
                onClick={() => setItems((current) => current.filter((_, i) => i !== index))}
                aria-label={`Remover ${item.category}`}
                className="grid h-7 w-7 place-items-center rounded border border-white/10 text-neutral-500 hover:text-red-300"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" onClick={() => setItems((current) => [...current, { ...EMPTY }])} className="btn-secondary text-[10px]">
            <Plus className="h-3.5 w-3.5" /> Adicionar despesa
          </button>
          <button type="button" onClick={() => void evaluate()} disabled={busy || items.length === 0} className="btn-primary text-[10px]">
            {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
            Calcular cenário
          </button>
        </div>
        {error && <Alert className="mt-3">{error}</Alert>}
      </section>

      {result && (
        <section className="card p-5 sm:p-6" aria-live="polite">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[9px] uppercase tracking-[0.12em] text-neutral-500">Resultado</p>
              <p className="mt-1 text-[22px] font-medium text-neutral-100">
                {result.surplus >= 0 ? "Sobra" : "Déficit"} de {money(Math.abs(result.surplus))}
              </p>
              <p className="mt-1 text-[11px] text-neutral-400">
                {money(result.totalExpenses)} em despesas · {result.savingsRatePercent}% de capacidade de economia
              </p>
            </div>
            <span className="pill text-[10px]">{labelFor(result.classification)}</span>
          </div>

          <div className="mt-4 grid gap-2 sm:grid-cols-3">
            <Metric label="Fixas" value={money(result.fixedExpenses)} />
            <Metric label="Variáveis" value={money(result.variableExpenses)} />
            <Metric label="Não essenciais" value={money(result.nonEssentialExpenses)} />
          </div>

          <ul className="mt-4 space-y-2 text-[11px] leading-5 text-neutral-300">
            {result.suggestions.map((suggestion) => (
              <li key={suggestion} className="flex gap-2">
                <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-accent" />
                {suggestion}
              </li>
            ))}
          </ul>
          <p className="mt-3 text-[9px] leading-4 text-neutral-600">{result.disclaimer}</p>

          {lessonId && exercise && (
            <div className="mt-4 border-t border-white/[0.07] pt-4">
              {completion ? (
                <div className="flex flex-wrap items-center gap-3 text-[11px] text-emerald-300">
                  <CheckCircle2 className="h-4 w-4" />
                  Atividade registrada{completion.xpAwarded > 0 ? ` · +${completion.xpAwarded} XP` : ""}.
                  <Link href={lessonSlug ? `/app/aprender/aula/${lessonSlug}` : "/app/aprender"} className="text-accent hover:underline">
                    Voltar à aula
                  </Link>
                </div>
              ) : (
                <button type="button" onClick={() => void complete()} disabled={busy} className="btn-primary text-[11px]">
                  {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                  Concluir atividade <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-white/[0.06] bg-white/[0.02] px-3 py-2">
      <p className="text-[9px] uppercase tracking-[0.1em] text-neutral-500">{label}</p>
      <p className="mt-1 text-[12px] font-medium text-neutral-200">{value}</p>
    </div>
  );
}

function labelFor(value: BudgetResult["classification"]) {
  switch (value) {
    case "DEFICIT":
      return "Déficit";
    case "TIGHT":
      return "Aperto";
    case "BALANCED":
      return "Equilibrado";
    default:
      return "Saudável";
  }
}
