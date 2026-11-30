import type { LessonStatus } from "@/types/api";

function numeric(value: number | null | undefined): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

/**
 * Regra de produto compartilhada com o website:
 * - 0 fichas bloqueia nova tentativa, inclusive após concluir a aula;
 * - backend anterior (sem `videoWatched`/`canStartQuiz`) usa o caminho legado
 *   e a autorização final fica no submit;
 * - no backend novo o vídeo precisa ter sido assistido antes do quiz.
 */
export function canStartQuiz(status: LessonStatus | null | undefined): boolean {
  if (!status) return false;
  if (typeof status.fichas === "number" && status.fichas <= 0) return false;
  if (status.canStartQuiz === undefined && status.videoWatched === undefined) {
    return true;
  }
  if (status.completed) return true;
  if (status.requiresVideo !== false && status.videoWatched === false) return false;
  return status.canStartQuiz !== false;
}

/** Reprovação só pode ser repetida enquanto houver fichas no servidor. */
export function canRetryQuiz(input: {
  passed: boolean;
  fichas?: number | null;
}): boolean {
  if (input.passed) return false;
  const remaining = numeric(input.fichas);
  return remaining === null || remaining > 0;
}

/** O backend novo expõe o progresso de vídeo/quiz; o antigo, não. */
export function hasAdvancedProgress(
  status: LessonStatus | null | undefined,
): boolean {
  return (
    status?.videoWatched !== undefined ||
    status?.canStartQuiz !== undefined ||
    status?.quizPassed !== undefined
  );
}
