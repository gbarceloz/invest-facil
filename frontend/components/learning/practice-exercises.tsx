"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight, CheckCircle2, ClipboardList, FlaskConical, Loader2 } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import type { LessonExercise, PracticeCompleteResult } from "@/lib/types";
import { Alert } from "@/components/ui";

type Question = {
  id: string;
  label: string;
  type?: string;
  placeholder?: string;
  options?: string[];
};

function questions(exercise: LessonExercise): Question[] {
  const raw = exercise.config?.questions;
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === "object"))
    .map((item, index) => ({
      id: String(item.id ?? `q${index + 1}`),
      label: String(item.label ?? `Pergunta ${index + 1}`),
      type: item.type === "select" ? "select" : "text",
      placeholder: item.placeholder ? String(item.placeholder) : undefined,
      options: Array.isArray(item.options) ? item.options.map(String) : undefined,
    }));
}

function labHref(exercise: LessonExercise, lessonSlug: string): string | null {
  const target = typeof exercise.config?.target === "string" ? exercise.config.target : null;
  const query = `?lesson=${encodeURIComponent(lessonSlug)}&exercise=${encodeURIComponent(exercise.slug)}`;
  if (target === "simulador") return `/app/simulador${query}`;
  if (target === "renda-fixa") return `/app/renda-fixa${query}`;
  if (target === "paper") return `/app/paper${query}`;
  switch (exercise.kind) {
    case "BUDGET_LAB":
      return `/app/labs/orcamento${query}`;
    case "RESERVE_LAB":
      return `/app/labs/reserva${query}`;
    case "FIXED_INCOME_LAB":
      return `/app/renda-fixa${query}`;
    case "PAPER_TRADING_LAB":
      return `/app/paper${query}`;
    default:
      return null;
  }
}

export function PracticeExercises({
  lessonId,
  lessonSlug,
  exercises,
  completedExerciseIds,
  onCompleted,
}: {
  lessonId: string;
  lessonSlug: string;
  exercises: LessonExercise[];
  completedExerciseIds: string[];
  onCompleted?: () => void;
}) {
  if (exercises.length === 0) return null;
  return (
    <section id="pratica" className="space-y-3">
      <div>
        <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-accent">
          Prática
        </p>
        <h2 className="mt-1 text-[18px] font-semibold text-neutral-100">
          Aplique o que acabou de aprender
        </h2>
        <p className="mt-1 text-[12px] leading-5 text-neutral-400">
          A atividade registra a conclusão no seu histórico. Abrir a tela não concede XP.
        </p>
      </div>
      {exercises.map((exercise) => (
        <PracticeExercise
          key={exercise.id}
          lessonId={lessonId}
          lessonSlug={lessonSlug}
          exercise={exercise}
          alreadyCompleted={completedExerciseIds.includes(exercise.id)}
          onCompleted={onCompleted}
        />
      ))}
    </section>
  );
}

function PracticeExercise({
  lessonId,
  lessonSlug,
  exercise,
  alreadyCompleted,
  onCompleted,
}: {
  lessonId: string;
  lessonSlug: string;
  exercise: LessonExercise;
  alreadyCompleted: boolean;
  onCompleted?: () => void;
}) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(alreadyCompleted);
  const [xp, setXp] = useState(0);
  const list = questions(exercise);
  const href = labHref(exercise, lessonSlug);
  const canSubmit =
    list.length > 0 && list.every((question) => (answers[question.id] ?? "").trim().length > 0);

  async function complete() {
    if (!canSubmit || busy || done) return;
    setBusy(true);
    setError(null);
    try {
      const result = await api.post<PracticeCompleteResult>(
        `/api/v1/learning/lessons/${lessonId}/exercises/${exercise.slug}/complete`,
        { result: "COMPLETED" },
      );
      setDone(true);
      setXp(result.xpAwarded);
      onCompleted?.();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Não foi possível concluir a atividade.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className="rounded-xl border border-white/[0.08] bg-[#111111] p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-accent/25 bg-accent/[0.07] text-accent">
          {href ? <FlaskConical className="h-4 w-4" /> : <ClipboardList className="h-4 w-4" />}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-[13px] font-semibold text-neutral-100">{exercise.title}</h3>
            {done && (
              <span className="inline-flex items-center gap-1 text-[10px] text-emerald-300">
                <CheckCircle2 className="h-3 w-3" /> concluída
              </span>
            )}
          </div>
          {exercise.description && (
            <p className="mt-1 text-[12px] leading-5 text-neutral-400">{exercise.description}</p>
          )}

          {href ? (
            <Link href={href} className="btn-secondary mt-3 text-[11px]">
              Abrir laboratório <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          ) : done ? (
            <p className="mt-3 text-[11px] text-emerald-300">
              Atividade registrada{xp > 0 ? ` · +${xp} XP` : ""}.
            </p>
          ) : (
            <div className="mt-3 space-y-3">
              {list.map((question) => (
                <label key={question.id} className="block text-[10px] font-medium text-neutral-400">
                  {question.label}
                  {question.type === "select" && question.options ? (
                    <select
                      value={answers[question.id] ?? ""}
                      onChange={(event) =>
                        setAnswers((current) => ({ ...current, [question.id]: event.target.value }))
                      }
                      className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-[12px] text-neutral-100 outline-none focus:border-accent/50"
                    >
                      <option value="">Selecione…</option>
                      {question.options.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      value={answers[question.id] ?? ""}
                      onChange={(event) =>
                        setAnswers((current) => ({ ...current, [question.id]: event.target.value }))
                      }
                      placeholder={question.placeholder}
                      className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-[12px] text-neutral-100 outline-none focus:border-accent/50"
                    />
                  )}
                </label>
              ))}
              {error && <Alert>{error}</Alert>}
              <button
                type="button"
                onClick={() => void complete()}
                disabled={!canSubmit || busy}
                className="btn-primary text-[11px] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                Concluir atividade
              </button>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
