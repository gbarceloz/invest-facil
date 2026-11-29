// Teste de integração real entre duas sessões independentes (site e app).
// Requer o backend real em execução e o profile dev (EXPOSE_DEV_TOKENS=true).
// Uso: node tools/sync-test.mjs
// Não imprime tokens. Cria um usuário descartável no banco local.

import assert from "node:assert/strict";

const API = (process.env.API_URL ?? "http://localhost:8081").replace(/\/+$/, "");
const stamp = Date.now();
const email = `sync-${stamp}@example.com`;
const password = "SyncTest1234!";

async function request(path, { method = "GET", token, body, headers } = {}) {
  const response = await fetch(`${API}${path}`, {
    method,
    headers: {
      Accept: "application/json",
      "X-Requested-With": "XMLHttpRequest",
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await response.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  return { status: response.status, data, headers: response.headers };
}

function must(result, label) {
  if (result.status < 200 || result.status >= 300) {
    throw new Error(
      `${label} falhou (${result.status}): ${JSON.stringify(result.data).slice(0, 500)}`,
    );
  }
  return result.data;
}

async function mobileLogin(label) {
  const data = must(
    await request("/api/v1/auth/mobile/login", {
      method: "POST",
      body: { email, password },
    }),
    `login ${label}`,
  );
  assert.ok(data.accessToken, `login ${label} sem accessToken`);
  assert.ok(data.refreshToken, `login ${label} sem refreshToken`);
  return data;
}

async function summary(token) {
  return must(await request("/api/v1/progress/summary", { token }), "progress summary");
}

async function gamification(token) {
  return must(await request("/api/v1/gamification/summary", { token }), "gamification summary");
}

const report = { api: API, email };
let stage = "start";

try {
  stage = "register";
  const register = must(
    await request("/api/v1/auth/register", {
      method: "POST",
      body: { name: "Sync Test", email, password },
    }),
    "register",
  );
  assert.ok(register.devVerificationToken, "devVerificationToken ausente");
  must(
    await request("/api/v1/auth/verify-email", {
      method: "POST",
      body: { token: register.devVerificationToken },
    }),
    "verify email",
  );

  // Duas sessões independentes: A representa o site, B o aplicativo.
  stage = "mobile login";
  const site = await mobileLogin("site");
  const app = await mobileLogin("app");

  stage = "baseline";
  const baseline = await summary(site.accessToken);
  assert.equal(baseline.completedLessons, 0);
  assert.equal(baseline.xp, 0);

  stage = "lesson";
  const lesson = must(
    await request("/api/v1/content/lessons/por-que-educacao-financeira"),
    "lesson",
  );
  assert.ok(lesson.id);

  // Site conclui a aula; app lê a evolução.
  stage = "site completes lesson";
  const complete = must(
    await request(`/api/v1/progress/lessons/${lesson.id}`, {
      method: "POST",
      token: site.accessToken,
    }),
    "complete lesson",
  );
  assert.equal(complete.alreadyCompleted, false);
  assert.equal(complete.xpAwarded, 50);

  stage = "app reads lesson progress";
  const afterLessonApp = await summary(app.accessToken);
  assert.equal(afterLessonApp.completedLessons, 1);
  assert.ok(afterLessonApp.completedLessonIds.includes(lesson.id));
  assert.equal(afterLessonApp.xp, complete.totalXp);
  assert.ok(afterLessonApp.xp >= 70, "XP da aula + conquista não refletido");

  // Repetir a conclusão não duplica XP.
  stage = "duplicate lesson";
  const duplicate = must(
    await request(`/api/v1/progress/lessons/${lesson.id}`, {
      method: "POST",
      token: app.accessToken,
    }),
    "duplicate lesson",
  );
  assert.equal(duplicate.alreadyCompleted, true);
  assert.equal(duplicate.xpAwarded, 0);
  assert.equal(duplicate.totalXp, complete.totalXp);

  // App envia o quiz; site lê o mesmo resultado.
  stage = "quiz";
  const quiz = must(
    await request(`/api/v1/progress/lessons/${lesson.id}/quiz`, { token: app.accessToken }),
    "quiz",
  );
  assert.equal(quiz.questions.length, 2);
  const answers = {
    answers: [
      { questionId: quiz.questions[0].id, selectedIndex: 1 },
      { questionId: quiz.questions[1].id, selectedIndex: 0 },
    ],
  };
  stage = "submit quiz";
  const quizResult = must(
    await request(`/api/v1/progress/lessons/${lesson.id}/quiz`, {
      method: "POST",
      token: app.accessToken,
      body: answers,
    }),
    "submit quiz",
  );
  assert.equal(quizResult.percent, 100);
  assert.equal(quizResult.passed, true);
  assert.equal(quizResult.xpAwarded, 30);

  stage = "cross-session summary";
  const afterQuizSite = await summary(site.accessToken);
  const afterQuizApp = await summary(app.accessToken);
  const gameSite = await gamification(site.accessToken);
  const gameApp = await gamification(app.accessToken);
  assert.equal(afterQuizSite.xp, afterQuizApp.xp);
  assert.equal(afterQuizSite.quizAttempts, 1);
  assert.equal(afterQuizApp.quizAttempts, 1);
  assert.equal(gameSite.level.number, gameApp.level.number);
  assert.equal(gameSite.level.name, gameApp.level.name);
  assert.equal(gameSite.achievementsUnlocked, gameApp.achievementsUnlocked);
  assert.ok(afterQuizSite.xp > afterLessonApp.xp);

  // Submissões concorrentes/repetidas não concedem XP de novo.
  stage = "concurrent quiz";
  const beforeConcurrent = afterQuizSite.xp;
  const [concurrentA, concurrentB] = await Promise.all([
    request(`/api/v1/progress/lessons/${lesson.id}/quiz`, {
      method: "POST",
      token: site.accessToken,
      body: answers,
    }),
    request(`/api/v1/progress/lessons/${lesson.id}/quiz`, {
      method: "POST",
      token: app.accessToken,
      body: answers,
    }),
  ]);
  assert.equal(concurrentA.status, 200);
  assert.equal(concurrentB.status, 200);
  const afterConcurrent = await summary(site.accessToken);
  assert.equal(afterConcurrent.xp, beforeConcurrent);
  assert.equal(afterConcurrent.quizAttempts, 3);

  // Rotação de refresh no endpoint mobile + rejeição de reuso.
  stage = "refresh rotation";
  const rotated = must(
    await request("/api/v1/auth/mobile/refresh", {
      method: "POST",
      headers: { "X-Refresh-Token": site.refreshToken },
    }),
    "mobile refresh",
  );
  assert.ok(rotated.accessToken);
  assert.ok(rotated.refreshToken);
  assert.notEqual(rotated.refreshToken, site.refreshToken);

  const rotatedSummary = await summary(rotated.accessToken);
  assert.equal(rotatedSummary.xp, afterConcurrent.xp);

  const reused = await request("/api/v1/auth/mobile/refresh", {
    method: "POST",
    headers: { "X-Refresh-Token": site.refreshToken },
  });
  assert.equal(reused.status, 401);

  Object.assign(report, {
    lesson: lesson.slug,
    xpBaseline: baseline.xp,
    xpAfterLesson: afterLessonApp.xp,
    xpAfterQuiz: afterQuizSite.xp,
    quizPercent: quizResult.percent,
    quizXpAwarded: quizResult.xpAwarded,
    duplicateLessonXp: duplicate.xpAwarded,
    concurrentQuizXpStable: afterConcurrent.xp === beforeConcurrent,
    level: gameApp.level.name,
    achievementsUnlocked: gameApp.achievementsUnlocked,
    refreshRotated: true,
    refreshReuseRejected: reused.status === 401,
    result: "PASS",
  });
  console.log(JSON.stringify(report, null, 2));
} catch (error) {
  report.result = "FAIL";
  report.stage = stage;
  report.error = error instanceof Error ? error.message : String(error);
  console.error(JSON.stringify(report, null, 2));
  process.exitCode = 1;
}
