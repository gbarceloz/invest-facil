import {
  canRetryQuiz,
  canStartQuiz,
  hasAdvancedProgress,
} from "@/features/learning/quiz-gate";
import type { LessonStatus } from "@/types/api";

const legacy: LessonStatus = { completed: false, bestQuizPercent: 0, attempts: 0 };

describe("quiz gate", () => {
  it("libera o caminho legado sem os campos novos", () => {
    expect(hasAdvancedProgress(legacy)).toBe(false);
    expect(canStartQuiz(legacy)).toBe(true);
  });

  it("bloqueia antes do vídeo no backend novo", () => {
    const status: LessonStatus = {
      ...legacy,
      videoWatched: false,
      quizPassed: false,
      canStartQuiz: true,
      fichas: 3,
      fichasMax: 3,
    };
    expect(hasAdvancedProgress(status)).toBe(true);
    expect(canStartQuiz(status)).toBe(false);
  });

  it("libera depois do vídeo e bloqueia com zero fichas", () => {
    const ready: LessonStatus = {
      ...legacy,
      videoWatched: true,
      canStartQuiz: true,
      fichas: 1,
    };
    expect(canStartQuiz(ready)).toBe(true);
    expect(canStartQuiz({ ...ready, fichas: 0 })).toBe(false);
  });

  it("libera aula textual sem video, respeitando fichas", () => {
    const text: LessonStatus = {
      ...legacy,
      videoWatched: false,
      canStartQuiz: true,
      requiresVideo: false,
      contentType: "TEXT",
      hasQuiz: true,
      fichas: 2,
    };
    expect(canStartQuiz(text)).toBe(true);
    expect(canStartQuiz({ ...text, fichas: 0 })).toBe(false);
  });

  it("mantém revisão bloqueada sem fichas mesmo com aula concluída", () => {
    expect(
      canStartQuiz({
        ...legacy,
        completed: true,
        videoWatched: true,
        canStartQuiz: true,
        fichas: 0,
      }),
    ).toBe(false);
  });

  it("só permite nova tentativa após reprovação com fichas", () => {
    expect(canRetryQuiz({ passed: false, fichas: 2 })).toBe(true);
    expect(canRetryQuiz({ passed: false, fichas: 0 })).toBe(false);
    expect(canRetryQuiz({ passed: false, fichas: null })).toBe(true);
    expect(canRetryQuiz({ passed: true, fichas: 2 })).toBe(false);
  });
});
