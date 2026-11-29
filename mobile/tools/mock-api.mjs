// Servidor de dados fictícios para validação visual do app (não é o backend real).
// Uso: node tools/mock-api.mjs
// Nunca use estes dados como evidência de integração com o backend.

import http from "node:http";

const PORT = 8081;
const ORIGIN = "http://localhost:8085";

const user = {
  id: "11111111-1111-4111-8111-111111111111",
  name: "Marina Lima",
  email: "marina@investfacil.local",
  role: "USER",
  emailVerified: true,
  mfaEnabled: false,
  avatarUrl: null,
  createdAt: "2026-09-12T10:00:00Z",
};

const achievements = [
  {
    id: "a1",
    code: "FIRST_LESSON",
    name: "Primeiro passo",
    description: "Conclua sua primeira aula.",
    xpReward: 20,
    unlocked: true,
    unlockedAt: "2026-09-12T10:10:00Z",
  },
  {
    id: "a2",
    code: "STREAK_3",
    name: "Três dias seguidos",
    description: "Mantenha uma sequência de 3 dias.",
    xpReward: 30,
    unlocked: true,
    unlockedAt: "2026-09-15T11:00:00Z",
  },
  {
    id: "a3",
    code: "QUIZ_80",
    name: "Boa leitura",
    description: "Acerte pelo menos 80% em um quiz.",
    xpReward: 40,
    unlocked: true,
    unlockedAt: "2026-09-20T09:00:00Z",
  },
  {
    id: "a4",
    code: "FIVE_LESSONS",
    name: "Ritmo constante",
    description: "Conclua 5 aulas.",
    xpReward: 50,
    unlocked: false,
    unlockedAt: null,
  },
  {
    id: "a5",
    code: "SIMULATOR",
    name: "Planejador",
    description: "Salve uma simulação de juros compostos.",
    xpReward: 50,
    unlocked: false,
    unlockedAt: null,
  },
  {
    id: "a6",
    code: "STREAK_7",
    name: "Semana completa",
    description: "Estude por 7 dias seguidos.",
    xpReward: 70,
    unlocked: false,
    unlockedAt: null,
  },
];

const lessons = {
  "primeiros-passos": [
    {
      id: "l1",
      slug: "por-que-educacao-financeira",
      title: "Por que educação financeira importa",
      estimatedMin: 4,
      order: 1,
      moduleId: "m1",
    },
    {
      id: "l2",
      slug: "orcamento-pessoal",
      title: "Orçamento pessoal sem planilha complicada",
      estimatedMin: 4,
      order: 2,
      moduleId: "m1",
    },
    {
      id: "l3",
      slug: "reserva-de-emergencia",
      title: "Reserva de emergência: seu colchão de segurança",
      estimatedMin: 4,
      order: 3,
      moduleId: "m1",
    },
  ],
  "juros-compostos": [
    {
      id: "l4",
      slug: "juros-compostos",
      title: "Juros compostos: a bola de neve",
      estimatedMin: 5,
      order: 1,
      moduleId: "m2",
    },
  ],
};

const categories = [
  {
    id: "c1",
    slug: "fundamentos",
    name: "Fundamentos financeiros",
    description: "Organize o presente, entenda o dinheiro e construa uma base segura antes de investir.",
    order: 1,
    modules: [
      {
        id: "m1",
        slug: "primeiros-passos",
        title: "Primeiros passos",
        description: "Orçamento, reserva de emergência e as decisões que vêm antes de qualquer investimento.",
        order: 1,
        lessonCount: 3,
      },
      {
        id: "m2",
        slug: "juros-compostos",
        title: "Juros compostos",
        description: "O tempo é o ingrediente principal.",
        order: 2,
        lessonCount: 1,
      },
    ],
  },
  {
    id: "c2",
    slug: "renda-fixa",
    name: "Renda fixa",
    description: "Entenda títulos públicos, CDB, liquidez e risco de crédito.",
    order: 2,
    modules: [
      {
        id: "m3",
        slug: "tesouro-direto",
        title: "Tesouro Direto",
        description: "Emprestar para o governo com clareza.",
        order: 1,
        lessonCount: 2,
      },
    ],
  },
  {
    id: "c3",
    slug: "cripto",
    name: "Bitcoin e cripto",
    description: "Blockchain, volatilidade e os golpes mais comuns.",
    order: 3,
    modules: [
      {
        id: "m4",
        slug: "bitcoin",
        title: "Bitcoin",
        description: "Uma rede monetária, não uma empresa.",
        order: 1,
        lessonCount: 2,
      },
    ],
  },
];

const progress = {
  totalLessons: 19,
  completedLessons: 7,
  percent: 37,
  quizAverage: 82,
  quizAttempts: 5,
  currentStreak: 4,
  bestStreak: 9,
  xp: 1240,
  level: "Investidor atento",
  nextLesson: {
    id: "l2",
    slug: "orcamento-pessoal",
    title: "Orçamento pessoal sem planilha complicada",
    moduleTitle: "Primeiros passos",
    categoryName: "Fundamentos financeiros",
    estimatedMin: 4,
  },
  completedLessonIds: ["l1", "l4"],
  categories: [
    { id: "c1", slug: "fundamentos", name: "Fundamentos financeiros", totalLessons: 8, completedLessons: 4, percent: 50 },
    { id: "c2", slug: "renda-fixa", name: "Renda fixa", totalLessons: 8, completedLessons: 3, percent: 38 },
    { id: "c3", slug: "cripto", name: "Bitcoin e cripto", totalLessons: 3, completedLessons: 0, percent: 0 },
  ],
  recent: [
    {
      lessonId: "l1",
      lessonSlug: "por-que-educacao-financeira",
      lessonTitle: "Por que educação financeira importa",
      completedAt: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString(),
    },
    {
      lessonId: "l4",
      lessonSlug: "juros-compostos",
      lessonTitle: "Juros compostos: a bola de neve",
      completedAt: new Date(Date.now() - 26 * 60 * 60 * 1000).toISOString(),
    },
  ],
};

const gamification = {
  xp: 1240,
  level: { number: 3, name: "Investidor atento", minXp: 1000, nextLevelXp: 2000 },
  xpToNextLevel: 760,
  progressPercent: 38,
  currentStreak: 4,
  bestStreak: 9,
  achievementsUnlocked: 3,
  achievementsTotal: 6,
  achievements,
};

const bitcoin = {
  asset: "Bitcoin",
  source: "CoinGecko (mock)",
  status: "FRESH",
  updatedAt: new Date().toISOString(),
  priceUsd: 91250.42,
  priceBrl: 512340.18,
  change24hPercent: 2.31,
  marketCapUsd: 1_810_000_000_000,
  marketCapBrl: 10_160_000_000_000,
  volume24hUsd: 42_300_000_000,
  volume24hBrl: 237_000_000_000,
  chart24h: [],
  chart7d: [],
  disclaimer: "Dados informativos. Não é recomendação de investimento.",
};

const sessions = [
  {
    id: "s1",
    ip: "192.168.0.10",
    userAgent: "Expo/Android",
    createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
    current: true,
  },
  {
    id: "s2",
    ip: "192.168.0.10",
    userAgent: "Mozilla/5.0 (Windows NT 10.0) Chrome/140",
    createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
    expiresAt: new Date(Date.now() + 20 * 24 * 60 * 60 * 1000).toISOString(),
    current: false,
  },
];

const xpHistory = [
  { amount: 100, reason: "LESSON_COMPLETED", lessonId: "l1", createdAt: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString() },
  { amount: 50, reason: "QUIZ_PASSED", lessonId: "l4", createdAt: new Date(Date.now() - 26 * 60 * 60 * 1000).toISOString() },
  { amount: 20, reason: "ACHIEVEMENT", lessonId: null, createdAt: "2026-09-12T10:10:00Z" },
  { amount: 100, reason: "LESSON_COMPLETED", lessonId: "l4", createdAt: "2026-09-15T11:00:00Z" },
  { amount: 40, reason: "ACHIEVEMENT", lessonId: null, createdAt: "2026-09-20T09:00:00Z" },
];

const lessonContent = `## O orçamento é um mapa, não uma prisão

Orçamento serve para mostrar **para onde o dinheiro vai**. Não precisa ser perfeito nem detalhado. Comece com três blocos: renda, gastos essenciais e tudo o mais.

## A referência 50/30/20

Uma regra simples para começar:

- **50%** para necessidades: moradia, alimentação, transporte, contas básicas.
- **30%** para desejos: lazer, assinaturas, roupas.
- **20%** para poupança e dívidas.

Ela é um ponto de partida, não uma lei. O importante é saber o número real.

## Como fazer em 20 minutos

1. Liste a renda líquida dos últimos três meses.
2. Classifique os gastos em fixos e variáveis.
3. Encontre os três maiores vazamentos.
4. Defina um valor automático para poupar no dia do salário.
5. Revise uma vez por mês, sem culpa.

> O melhor orçamento é o que você consegue manter.`;

function envelope(status, code, message) {
  return { status, code, message, details: null };
}

function send(response, status, body) {
  const payload = body === undefined ? "" : JSON.stringify(body);
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(payload),
    "Access-Control-Allow-Origin": ORIGIN,
    "Access-Control-Allow-Credentials": "true",
    "Access-Control-Expose-Headers": "X-RateLimit-Limit, X-RateLimit-Remaining, Retry-After",
    Vary: "Origin",
  });
  response.end(payload);
}

function send204(response) {
  response.writeHead(204, {
    "Access-Control-Allow-Origin": ORIGIN,
    "Access-Control-Allow-Credentials": "true",
    Vary: "Origin",
  });
  response.end();
}

function readBody(request) {
  return new Promise((resolve) => {
    let data = "";
    request.on("data", (chunk) => {
      data += chunk;
    });
    request.on("end", () => {
      try {
        resolve(data ? JSON.parse(data) : {});
      } catch {
        resolve({});
      }
    });
  });
}

const server = http.createServer(async (request, response) => {
  const url = new URL(request.url ?? "/", `http://localhost:${PORT}`);
  const path = url.pathname;

  if (request.method === "OPTIONS") {
    response.writeHead(204, {
      "Access-Control-Allow-Origin": ORIGIN,
      "Access-Control-Allow-Credentials": "true",
      "Access-Control-Allow-Methods": "GET, POST, PATCH, DELETE, OPTIONS",
      "Access-Control-Allow-Headers":
        "Authorization, Content-Type, Accept, X-Requested-With, X-Refresh-Token, Origin",
      "Access-Control-Max-Age": "3600",
      Vary: "Origin",
    });
    response.end();
    return;
  }

  if (path === "/api/v1/auth/login" && request.method === "POST") {
    const body = await readBody(request);
    if (body.email !== "marina@investfacil.local" || body.password !== "demo1234") {
      send(response, 401, envelope(401, "INVALID_CREDENTIALS", "E-mail ou senha inválidos."));
      return;
    }
    send(response, 200, {
      accessToken: "mock-access-token",
      expiresIn: 900,
      user,
      mfaRequired: false,
      challengeToken: null,
      refreshToken: "mock-refresh-token",
      message: null,
    });
    return;
  }

  if (path === "/api/v1/auth/refresh" && request.method === "POST") {
    send(response, 200, {
      accessToken: "mock-access-token-2",
      expiresIn: 900,
      user,
      mfaRequired: false,
      challengeToken: null,
      refreshToken: "mock-refresh-token-2",
      message: null,
    });
    return;
  }

  if (path === "/api/v1/auth/logout" && request.method === "POST") {
    send204(response);
    return;
  }

  if (path === "/api/v1/auth/register" && request.method === "POST") {
    const body = await readBody(request);
    send(response, 201, {
      message: `Conta criada para ${body.email ?? "seu e-mail"}. Confirme o endereço para ativar.`,
      devVerificationToken: "mock-verification-token-123",
    });
    return;
  }

  if (path === "/api/v1/auth/verify-email" && request.method === "POST") {
    send(response, 200, { message: "E-mail confirmado. Sua conta está ativa." });
    return;
  }

  if (path === "/api/v1/auth/forgot-password" && request.method === "POST") {
    send(response, 200, {
      message: "Se o e-mail estiver cadastrado, enviaremos as instruções.",
    });
    return;
  }

  if (path === "/api/v1/users/me" && request.method === "GET") {
    send(response, 200, user);
    return;
  }

  if (path === "/api/v1/gamification/summary" && request.method === "GET") {
    send(response, 200, gamification);
    return;
  }

  if (path === "/api/v1/gamification/xp" && request.method === "GET") {
    send(response, 200, xpHistory);
    return;
  }

  if (path === "/api/v1/progress/summary" && request.method === "GET") {
    send(response, 200, progress);
    return;
  }

  if (path === "/api/v1/bitcoin/market" && request.method === "GET") {
    send(response, 200, { ...bitcoin, updatedAt: new Date().toISOString() });
    return;
  }

  if (path === "/api/v1/content/categories" && request.method === "GET") {
    send(response, 200, categories);
    return;
  }

  if (path.startsWith("/api/v1/content/modules/") && request.method === "GET") {
    const slug = path.split("/").pop();
    const found = categories
      .flatMap((category) =>
        category.modules.map((module) => ({
          ...module,
          categorySlug: category.slug,
          categoryName: category.name,
        })),
      )
      .find((module) => module.slug === slug);

    if (!found) {
      send(response, 404, envelope(404, "MODULE_NOT_FOUND", "Módulo não encontrado."));
      return;
    }

    send(response, 200, {
      ...found,
      lessons: lessons[found.slug] ?? [],
    });
    return;
  }

  if (path.startsWith("/api/v1/content/lessons/") && path.endsWith("/video")) {
    send(response, 404, envelope(404, "VIDEO_NOT_FOUND", "Vídeo em preparação."));
    return;
  }

  if (path.startsWith("/api/v1/content/lessons/") && request.method === "GET") {
    const slug = path.split("/").pop();
    const lesson = Object.values(lessons)
      .flat()
      .find((item) => item.slug === slug);

    if (!lesson) {
      send(response, 404, envelope(404, "LESSON_NOT_FOUND", "Aula não encontrada."));
      return;
    }

    send(response, 200, {
      ...lesson,
      contentMd: lessonContent,
      moduleSlug: "primeiros-passos",
      moduleTitle: "Primeiros passos",
      categorySlug: "fundamentos",
      categoryName: "Fundamentos financeiros",
      relatedArticles: [],
    });
    return;
  }

  if (path.startsWith("/api/v1/progress/lessons/")) {
    const lessonId = path.split("/")[5];
    if (request.method === "GET") {
      send(response, 200, {
        completed: progress.completedLessonIds.includes(lessonId),
        bestQuizPercent: 82,
        attempts: 2,
      });
      return;
    }
    if (request.method === "POST") {
      if (!progress.completedLessonIds.includes(lessonId)) {
        progress.completedLessonIds.push(lessonId);
        progress.completedLessons += 1;
        progress.percent = Math.round((progress.completedLessons / progress.totalLessons) * 100);
        progress.xp += 100;
        gamification.xp += 100;
        gamification.progressPercent = Math.round(
          ((gamification.xp - gamification.level.minXp) /
            (gamification.level.nextLevelXp - gamification.level.minXp)) *
            100,
        );
      }
      send(response, 201, {
        alreadyCompleted: false,
        xpAwarded: 100,
        totalXp: gamification.xp,
        level: gamification.level.name,
        currentStreak: progress.currentStreak,
      });
      return;
    }
  }

  if (path === "/api/v1/auth/sessions" && request.method === "GET") {
    send(response, 200, sessions);
    return;
  }

  if (path.startsWith("/api/v1/auth/sessions/") && request.method === "DELETE") {
    send204(response);
    return;
  }

  if (path === "/api/v1/auth/sessions" && request.method === "DELETE") {
    send204(response);
    return;
  }

  send(response, 404, envelope(404, "NOT_FOUND", `Endpoint mock não mapeado: ${request.method} ${path}`));
});

server.listen(PORT, () => {
  console.log(`Mock API em http://localhost:${PORT} (origem permitida: ${ORIGIN})`);
  console.log("Login: marina@investfacil.local / demo1234");
});
