"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, CheckCircle2, Loader2, Target } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import { money } from "@/lib/format";
import type { PracticeCompleteResult, ReserveResult } from "@/lib/types";
import { Alert } from "@/components/ui";

export default function ReserveLabPage() {
  const [expenses, setExpenses] = useState("2000");
  const [months, setMonths] = useState("6");
  const [current, setCurrent] = useState("0");
  const [result, setResult] = useState<ReserveResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [goalCreated, setGoalCreated] = useState(false);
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

  async function evaluate() {
    setBusy(true);
    setError(null);
    try {
      setResult(
        await api.post<ReserveResult>("/api/v1/labs/reserve/evaluate", {
          monthlyExpenses: Number(expenses) || 0,
          months: Number(months) || 1,
          currentReserve: Number(current) || 0,
        }),
      );
      setGoalCreated(false);
      setCompletion(null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Não foi possível calcular a reserva.");
    } finally {
      setBusy(false);
    }
  }

  async function createGoal() {
    if (!result) return;
    setBusy(true);
    setError(null);
    try {
      await api.post("/api/v1/goals", {
        title: "Reserva de emergência",
        category: "EMERGENCY",
        targetAmount: result.target,
        initialAmount: result.currentReserve,
        priority: "HIGH",
        notes: `Criada no laboratório de reserva: ${result.months} meses de despesas.`,
      });
      setGoalCreated(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Não foi possível criar a meta.");
    } finally {
      setBusy(false);
    }
  }

  async function complete() {
    if (!lessonId || !exercise || !result) return;
    setBusy(true);
    setError(null);
    try {
      setCompletion(
        await api.post<PracticeCompleteResult>(
          `/api/v1/learning/lessons/${lessonId}/exercises/${exercise}/complete`,
          { result: "COMPLETED" },
        ),
      );
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Não foi possível registrar a atividade.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Link
        href={lessonSlug ? `/app/aprender/aula/${lessonSlug}` : "/app"}
        className="inline-flex items-center gap-2 text-[11px] text-neutral-400 hover:text-accent"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Voltar
      </Link>
      <header>
        <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-accent">
          Laboratório prático
        </p>
        <h1 className="mt-2 text-[30px] font-medium tracking-[-0.04em] text-neutral-100">
          Reserva de emergência
        </h1>
        <p className="mt-2 max-w-2xl text-[12px] leading-6 text-neutral-400">
          Informe despesas mensais aproximadas e veja uma referência de reserva. O cálculo é
          educativo, não uma garantia, e não movimenta dinheiro.
        </p>
      </header>

      <section className="card p-5 sm:p-6">
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="text-[10px] font-medium text-neutral-400">
            Despesas essenciais/mês
            <input
              type="number"
              min={0}
              step="0.01"
              value={expenses}
              onChange={(event) => setExpenses(event.target.value)}
              className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-[13px] text-neutral-100 outline-none focus:border-accent/50"
            />
          </label>
          <label className="text-[10px] font-medium text-neutral-400">
            Meses de cobertura
            <input
              type="number"
              min={1}
              max={24}
              value={months}
              onChange={(event) => setMonths(event.target.value)}
              className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-[13px] text-neutral-100 outline-none focus:border-accent/50"
            />
          </label>
          <label className="text-[10px] font-medium text-neutral-400">
            Reserva atual
            <input
              type="number"
              min={0}
              step="0.01"
              value={current}
              onChange={(event) => setCurrent(event.target.value)}
              className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-[13px] text-neutral-100 outline-none focus:border-accent/50"
            />
          </label>
        </div>
        <button type="button" onClick={() => void evaluate()} disabled={busy} className="btn-primary mt-4 text-[11px]">
          {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
          Calcular reserva
        </button>
        {error && <Alert className="mt-3">{error}</Alert>}
      </section>

      {result && (
        <section className="card p-5 sm:p-6" aria-live="polite">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[9px] uppercase tracking-[0.12em] text-neutral-500">Objetivo de referência</p>
              <p className="mt-1 text-[26px] font-medium text-neutral-100">{money(result.target)}</p>
              <p className="mt-1 text-[11px] text-neutral-400">
                {money(result.monthlyExpenses)} × {result.months} meses · faltam {money(result.gap)}
              </p>
            </div>
            <span className="pill text-[10px]">{result.progressPercent}%</span>
          </div>

          <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/[0.06]">
            <div
              className="h-full rounded-full bg-accent transition-all"
              style={{ width: `${Math.min(100, result.progressPercent)}%` }}
            />
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" onClick={() => void createGoal()} disabled={busy || goalCreated} className="btn-secondary text-[10px]">
              {goalCreated ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-300" /> : <Target className="h-3.5 w-3.5" />}
              {goalCreated ? "Meta criada" : "Criar meta de reserva"}
            </button>
            {lessonId && exercise && (
              <button type="button" onClick={() => void complete()} disabled={busy || !!completion} className="btn-primary text-[10px]">
                {completion ? <CheckCircle2 className="h-3.5 w-3.5" /> : null}
                {completion
                  ? `Atividade registrada${completion.xpAwarded > 0 ? ` · +${completion.xpAwarded} XP` : ""}`
                  : "Concluir atividade"}
              </button>
            )}
          </div>
          <p className="mt-3 text-[9px] leading-4 text-neutral-600">{result.disclaimer}</p>
        </section>
      )}
    </div>
  );
}
