"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import type { LessonDetail, PracticeCompleteResult } from "@/lib/types";
import { Alert } from "@/components/ui";

/**
 * Conclusão de uma atividade prática iniciada a partir de uma aula.
 * Só aparece quando a página informa que uma ação válida foi executada.
 */
export function LabCompletion({ ready }: { ready: boolean }) {
  const [lessonId, setLessonId] = useState<string | null>(null);
  const [exercise, setExercise] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<PracticeCompleteResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    const lesson = query.get("lesson");
    setExercise(query.get("exercise"));
    if (!lesson) return;
    void api
      .get<LessonDetail>(`/api/v1/content/lessons/${lesson}`)
      .then((data) => setLessonId(data.id))
      .catch(() => setLessonId(null));
  }, []);

  if (!ready || !lessonId || !exercise) return null;

  async function complete() {
    if (!lessonId || !exercise) return;
    setBusy(true);
    setError(null);
    try {
      setDone(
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
    <div className="mt-4 rounded-lg border border-accent/20 bg-accent/[0.04] p-4">
      {done ? (
        <p className="inline-flex items-center gap-2 text-[11px] text-emerald-300">
          <CheckCircle2 className="h-4 w-4" />
          Atividade registrada{done.xpAwarded > 0 ? ` · +${done.xpAwarded} XP` : ""}.
        </p>
      ) : (
        <>
          <p className="text-[10px] leading-5 text-neutral-400">
            Você executou a ação desta prática. Registre a conclusão para receber o XP e atualizar
            seu histórico.
          </p>
          <button
            type="button"
            onClick={() => void complete()}
            disabled={busy}
            className="btn-primary mt-2 text-[10px]"
          >
            {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
            Concluir atividade
          </button>
        </>
      )}
      {error && <Alert className="mt-2">{error}</Alert>}
    </div>
  );
}
