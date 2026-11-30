"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, ArrowLeft, BarChart3, CheckCircle2, Loader2, RefreshCw } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import type { AdminLessonView } from "@/lib/types";
import { Alert, Spinner } from "@/components/ui";

const NEXT_ACTION: Partial<Record<AdminLessonView["contentStatus"], { label: string; status: AdminLessonView["contentStatus"] }>> = {
  DRAFT: { label: "Enviar para revisão", status: "IN_REVIEW" },
  IN_REVIEW: { label: "Aprovar", status: "APPROVED" },
  APPROVED: { label: "Publicar", status: "PUBLISHED" },
  PUBLISHED: { label: "Arquivar", status: "ARCHIVED" },
  ARCHIVED: { label: "Reabrir rascunho", status: "DRAFT" },
};

export default function AdminContentPage() {
  const [lessons, setLessons] = useState<AdminLessonView[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [filter, setFilter] = useState("");

  async function load() {
    setLoading(true);
    setError(null);
    try {
      setLessons(await api.get<AdminLessonView[]>("/api/v1/admin/content/lessons"));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Acesso administrativo indisponível.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  const visible = useMemo(() => {
    const term = filter.trim().toLowerCase();
    if (!term) return lessons;
    return lessons.filter(
      (lesson) =>
        lesson.title.toLowerCase().includes(term) ||
        lesson.slug.toLowerCase().includes(term) ||
        lesson.moduleTitle?.toLowerCase().includes(term),
    );
  }, [lessons, filter]);

  async function transition(lesson: AdminLessonView, status: AdminLessonView["contentStatus"]) {
    setBusyId(lesson.id);
    setError(null);
    setMessage(null);
    try {
      const updated = await api.patch<AdminLessonView>(`/api/v1/admin/content/lessons/${lesson.id}`, {
        contentStatus: status,
      });
      setLessons((current) => current.map((item) => (item.id === updated.id ? updated : item)));
      setMessage(`${lesson.title}: ${updated.contentStatus}`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Não foi possível atualizar o conteúdo.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/app" className="inline-flex items-center gap-2 text-[11px] text-neutral-400 hover:text-accent">
          <ArrowLeft className="h-3.5 w-3.5" /> Voltar ao app
        </Link>
        <Link href="/app/admin/analytics" className="inline-flex items-center gap-2 text-[11px] text-accent hover:underline">
          <BarChart3 className="h-3.5 w-3.5" /> Analytics
        </Link>
      </div>
      <header>
        <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-accent">Operação editorial</p>
        <h1 className="mt-2 text-[30px] font-medium tracking-[-0.04em] text-neutral-100">Conteúdo</h1>
        <p className="mt-2 max-w-2xl text-[12px] leading-6 text-neutral-400">
          Fluxo: rascunho → revisão → aprovado → publicado. A publicação valida objetivos, fontes,
          revisão editorial, vídeo quando aplicável e explicação das questões.
        </p>
      </header>

      <div className="flex flex-wrap items-center gap-2">
        <input
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
          placeholder="Filtrar por aula, slug ou módulo"
          className="min-w-[240px] flex-1 rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-[12px] text-neutral-100 outline-none focus:border-accent/50"
        />
        <button type="button" onClick={() => void load()} disabled={loading} className="btn-secondary text-[10px]">
          {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
          Atualizar
        </button>
      </div>

      {error && <Alert>{error}</Alert>}
      {message && <Alert tone="success">{message}</Alert>}
      {loading && lessons.length === 0 && <Spinner label="Carregando conteúdo" />}

      <div className="space-y-2">
        {visible.map((lesson) => {
          const next = NEXT_ACTION[lesson.contentStatus];
          return (
            <article key={lesson.id} className="card p-4 sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-[14px] font-semibold text-neutral-100">{lesson.title}</h2>
                    <span className="pill text-[9px]">{statusLabel(lesson.contentStatus)}</span>
                    <span className="text-[9px] text-neutral-600">v{lesson.version}</span>
                  </div>
                  <p className="mt-1 text-[10px] text-neutral-500">
                    {lesson.moduleTitle ?? "Sem módulo"} · {lesson.contentType} · {lesson.estimatedMin} min ·{" "}
                    {lesson.resourceCount} fontes · {lesson.exerciseCount} práticas
                    {lesson.hasQuiz ? " · quiz" : " · sem quiz"}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {next && (
                    <button
                      type="button"
                      onClick={() => void transition(lesson, next.status)}
                      disabled={busyId === lesson.id}
                      className="btn-primary text-[10px]"
                    >
                      {busyId === lesson.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                      {next.label}
                    </button>
                  )}
                  <Link href={`/app/aprender/aula/${lesson.slug}`} className="btn-secondary text-[10px]">
                    Abrir
                  </Link>
                </div>
              </div>

              {lesson.validationIssues.length > 0 ? (
                <div className="mt-3 rounded-lg border border-amber-500/20 bg-amber-500/[0.05] px-3 py-2">
                  <p className="flex items-center gap-1.5 text-[9px] font-semibold uppercase tracking-[0.1em] text-amber-200">
                    <AlertTriangle className="h-3 w-3" /> Pendências para publicar
                  </p>
                  <ul className="mt-1 grid gap-1 text-[10px] text-neutral-400 sm:grid-cols-2">
                    {lesson.validationIssues.map((issue) => (
                      <li key={issue}>· {issue}</li>
                    ))}
                  </ul>
                </div>
              ) : (
                <p className="mt-3 inline-flex items-center gap-1.5 text-[10px] text-emerald-300">
                  <CheckCircle2 className="h-3 w-3" /> Requisitos editoriais completos
                </p>
              )}
            </article>
          );
        })}
      </div>
      {!loading && visible.length === 0 && (
        <p className="card p-6 text-center text-[12px] text-neutral-500">Nenhuma aula encontrada.</p>
      )}
    </div>
  );
}

function statusLabel(status: AdminLessonView["contentStatus"]) {
  switch (status) {
    case "DRAFT":
      return "Rascunho";
    case "IN_REVIEW":
      return "Em revisão";
    case "APPROVED":
      return "Aprovado";
    case "PUBLISHED":
      return "Publicado";
    default:
      return "Arquivado";
  }
}
