"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, BarChart3, Loader2, RefreshCw } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import type { AdminAnalytics } from "@/lib/types";
import { Alert, Spinner } from "@/components/ui";

export default function AdminAnalyticsPage() {
  const [data, setData] = useState<AdminAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      setData(await api.get<AdminAnalytics>("/api/v1/admin/analytics/overview"));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Acesso administrativo indisponível.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/app/admin/conteudo" className="inline-flex items-center gap-2 text-[11px] text-neutral-400 hover:text-accent">
          <ArrowLeft className="h-3.5 w-3.5" /> Conteúdo
        </Link>
        <button type="button" onClick={() => void load()} disabled={loading} className="btn-secondary text-[10px]">
          {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
          Atualizar
        </button>
      </div>
      <header>
        <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-accent">Operação</p>
        <h1 className="mt-2 text-[30px] font-medium tracking-[-0.04em] text-neutral-100">Analytics educacional</h1>
        <p className="mt-2 max-w-2xl text-[12px] leading-6 text-neutral-400">
          Métricas agregadas e pseudônimas. Não exibimos respostas financeiras, senhas ou conteúdo
          pessoal; os eventos não substituem avaliação de aprendizagem.
        </p>
      </header>

      {error && <Alert>{error}</Alert>}
      {loading && !data && <Spinner label="Carregando métricas" />}

      {data && (
        <>
          <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Metric label="Alunos" value={data.totalStudents} hint="contas não excluídas" />
            <Metric label="Ativos (7d)" value={data.activeStudents7d} hint="iniciaram aula" />
            <Metric label="Eventos (7d)" value={data.events7d} hint="aprendizagem registrada" />
            <Metric label="Práticas" value={data.labsCompleted} hint="atividades concluídas" />
          </section>

          <section className="card p-5 sm:p-6">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-accent" />
              <h2 className="text-[13px] font-semibold text-neutral-100">Funil de aprendizagem</h2>
            </div>
            <p className="mt-1 text-[10px] text-neutral-500">
              Percentual relativo a quem iniciou o onboarding. Usuários anteriores à M13 podem não
              aparecer no início do funil.
            </p>
            <div className="mt-5 space-y-3">
              {data.funnel.map((step) => (
                <div key={step.key}>
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="text-neutral-300">{step.label}</span>
                    <span className="text-neutral-500">
                      {step.count} · {step.percent}%
                    </span>
                  </div>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-white/[0.06]">
                    <div className="h-full rounded-full bg-accent" style={{ width: `${Math.min(100, step.percent)}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="grid gap-3 sm:grid-cols-2">
            <div className="card p-5">
              <h2 className="text-[12px] font-semibold text-neutral-100">Eventos mais frequentes (30d)</h2>
              <ul className="mt-3 space-y-2">
                {data.topEvents.map((event) => (
                  <li key={event.eventType} className="flex items-center justify-between text-[10px]">
                    <span className="text-neutral-400">{event.eventType}</span>
                    <span className="text-neutral-200">{event.count}</span>
                  </li>
                ))}
                {data.topEvents.length === 0 && <li className="text-[10px] text-neutral-500">Sem eventos ainda.</li>}
              </ul>
            </div>
            <div className="card p-5">
              <h2 className="text-[12px] font-semibold text-neutral-100">Resumo</h2>
              <dl className="mt-3 space-y-2 text-[10px]">
                <Row label="Onboarding iniciado" value={data.onboardingStarted} />
                <Row label="Onboarding concluído" value={data.onboardingCompleted} />
                <Row label="Aulas iniciadas" value={data.firstLessonStarted} />
                <Row label="Aulas concluídas" value={data.lessonsCompleted} />
                <Row label="Quizzes enviados" value={data.quizzesSubmitted} />
              </dl>
            </div>
          </section>
        </>
      )}
    </div>
  );
}

function Metric({ label, value, hint }: { label: string; value: number; hint: string }) {
  return (
    <div className="card p-4">
      <p className="text-[9px] uppercase tracking-[0.12em] text-neutral-500">{label}</p>
      <p className="mt-1 text-[24px] font-medium text-neutral-100">{value}</p>
      <p className="mt-1 text-[9px] text-neutral-600">{hint}</p>
    </div>
  );
}

function Row({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex items-center justify-between">
      <dt className="text-neutral-500">{label}</dt>
      <dd className="text-neutral-200">{value}</dd>
    </div>
  );
}
