"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Bitcoin,
  BookOpen,
  Clock3,
  CloudOff,
  Flame,
  Landmark,
  Layers,
  LineChart,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Target,
  Ticket,
  TrendingDown,
  TrendingUp,
  Trophy,
  Wallet,
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useAppData } from "@/lib/app-data";
import { api } from "@/lib/api";
import { cn, compactUsd, dateLong, dayCount, money, relativeTime, signedPercent, usd } from "@/lib/format";
import { moneyCents } from "@/lib/onboarding";
import { resolveFichas, resolveFichasMax, resolveStreak } from "@/lib/learning";
import type { BitcoinMarketResponse, GoalSummary, LearningDashboard } from "@/lib/types";
import { Fina } from "@/components/onboarding/fina";
import { FinancialHealthPanel } from "@/components/onboarding/health-result";
import { ProgressBar } from "@/components/progress";
import { FinancialDataDialog } from "@/components/dashboard/financial-data-dialog";
import { Sparkline } from "@/components/dashboard/sparkline";
import { Disclaimer, Skeleton } from "@/components/ui";

const TRAIL_ICONS = [
  Wallet,
  TrendingUp,
  Landmark,
  LineChart,
  Layers,
  Bitcoin,
  ShieldCheck,
  Target,
];

export default function DashboardPage() {
  const { user } = useAuth();
  const { gamification, progress, onboarding, onboardingError, loading, reload } = useAppData();
  const [market, setMarket] = useState<BitcoinMarketResponse | null>(null);
  const [marketLoading, setMarketLoading] = useState(true);
  const [goals, setGoals] = useState<GoalSummary | null>(null);
  const [learning, setLearning] = useState<LearningDashboard | null>(null);
  const [today, setToday] = useState("");
  const [reveal, setReveal] = useState(false);
  const [financialDialogOpen, setFinancialDialogOpen] = useState(false);

  const loadMarket = useCallback(async () => {
    setMarketLoading(true);
    try {
      const data = await api.get<BitcoinMarketResponse>("/api/v1/bitcoin/market");
      setMarket(data);
    } catch {
      setMarket(null);
    } finally {
      setMarketLoading(false);
    }
  }, []);

  const loadLearning = useCallback(async () => {
    try {
      setLearning(await api.get<LearningDashboard>("/api/v1/learning/dashboard"));
    } catch {
      setLearning(null);
    }
  }, []);

  useEffect(() => {
    if (user) void loadLearning();
  }, [user, loadLearning, progress?.completedLessons]);

  const snoozeRecommendation = useCallback(
    async (key: string) => {
      try {
        const encodedKey = encodeURIComponent(key);
        await api.post(`/api/v1/learning/recommendations/${encodedKey}/snooze`, {
          days: 7,
        });
        await loadLearning();
      } catch {
        // A recomendação continua visível se o adiamento falhar.
      }
    },
    [loadLearning],
  );

  useEffect(() => {
    setToday(dateLong());
    setReveal(new URLSearchParams(window.location.search).get("revelar") === "1");
    const timer = window.setTimeout(() => {
      if (window.location.search.includes("revelar=1")) {
        window.history.replaceState({}, "", "/app");
      }
    }, 2200);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    void api.get<GoalSummary>("/api/v1/goals/summary")
      .then(setGoals)
      .catch(() => setGoals(null));
  }, []);

  useEffect(() => {
    void loadMarket();
  }, [loadMarket]);

  const closeFinancialDialog = useCallback(() => setFinancialDialogOpen(false), []);

  const saveFinancials = useCallback(
    async (savingsCapacityCents: number | null, essentialExpensesCents: number | null) => {
      if (!onboarding?.answers) {
        throw new Error(
          "Não foi possível carregar suas respostas. Use “Ajustar meu perfil” para atualizar tudo.",
        );
      }
      await api.put("/api/v1/onboarding/me", {
        name: user?.name?.trim() || onboarding.name || "Investidor",
        answers: {
          ...onboarding.answers,
          savingsCapacityCents,
          essentialExpensesCents,
        },
      });
      await reload();
    },
    [onboarding, user, reload],
  );

  const firstName = user?.name?.split(" ")[0] ?? "investidor";
  const next = progress?.nextLesson;
  const positive = (market?.change24hPercent ?? 0) >= 0;
  const streak = resolveStreak(gamification, progress);
  const fichas = resolveFichas(gamification);
  const fichasMax = resolveFichasMax(gamification);
  const health = onboarding?.health;
  const timeline = progress?.categories ?? [];
  const trailLessons = timeline.reduce((sum, item) => sum + item.totalLessons, 0);
  const trailCompleted = timeline.reduce((sum, item) => sum + item.completedLessons, 0);
  const nextAchievement = gamification?.achievements.find((achievement) => !achievement.unlocked) ?? null;
  const recentActivity = progress?.recent?.slice(0, 2) ?? [];
  const missingMetricsHint = !health
    ? null
    : health.monthlySavingsCents == null && health.emergencyFundGoalCents == null
      ? "Complete seu perfil para calcular economia e reserva."
      : health.monthlySavingsCents == null
        ? "Complete seu perfil para calcular a economia mensal."
        : health.emergencyFundGoalCents == null
          ? "Complete seu perfil para calcular a meta de reserva."
          : null;
  const startHref = next ? `/app/aprender/aula/${next.slug}` : "/app/mercado-financeiro";

  const revealStyle = (delayMs: number) => ({
    transitionDelay: `${delayMs}ms`,
    ...(reveal ? { animationDelay: `${delayMs}ms` } : {}),
  });

  return (
    <div className="mx-auto max-w-5xl space-y-5 pb-8">
      <header
        data-reveal-auto="up"
        className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"
      >
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-neutral-500">
            {today || "—"}
          </p>
          <h1 className="mt-2 max-w-3xl text-[28px] font-medium tracking-[-0.04em] text-neutral-100 sm:text-[34px]">
            Olá, {firstName}.{" "}
            {loading
              ? "Carregando seu plano…"
              : health
                ? "Seu plano está pronto."
                : onboardingError
                  ? "Não conseguimos carregar seu plano."
                  : "Vamos montar seu plano."}
          </h1>
        </div>
        <div className="flex items-center gap-2 pb-1 text-[10px] text-neutral-500">
          <span
            className={cn(
              "h-1.5 w-1.5 rounded-full motion-reduce:animate-none",
              loading
                ? "animate-pulse bg-accent"
                : onboardingError
                  ? "bg-amber-400"
                  : "bg-emerald-400",
            )}
            aria-hidden="true"
          />
          {loading ? "Sincronizando dados" : onboardingError ? "Dados parciais" : "Tudo atualizado"}
        </div>
      </header>

      <section
        data-reveal-auto="up"
        className={cn(
          "dashboard-hero relative overflow-hidden rounded-2xl border border-white/[0.08] p-6 sm:p-8",
          reveal && "onb-enter",
        )}
        style={revealStyle(0)}
      >
        <div
          className="dashboard-aurora pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full blur-3xl"
          aria-hidden="true"
        />
        <div
          className="dashboard-grid-lines pointer-events-none absolute inset-0 opacity-50"
          aria-hidden="true"
        />

        <div className="relative flex flex-col gap-7 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 max-w-xl flex-1">
            <span className="inline-flex items-center gap-1.5 rounded-md border border-accent/25 bg-accent/[0.07] px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.14em] text-accent">
              <Sparkles className="h-3 w-3" aria-hidden="true" /> Seu ponto de partida
            </span>

            {loading ? (
              <div className="mt-4 space-y-3" aria-hidden="true">
                <Skeleton className="h-3 w-36" />
                <Skeleton className="h-8 w-4/5" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-5/6" />
                <div className="mt-4 flex flex-wrap gap-2">
                  <Skeleton className="h-10 w-44" />
                  <Skeleton className="h-10 w-36" />
                </div>
              </div>
            ) : health ? (
              <>
                <p className="mt-4 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-neutral-500">
                  <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden="true" />
                  Plano personalizado · {health.bandLabel}
                </p>
                <h2 className="mt-2 text-balance text-[27px] font-medium tracking-[-0.045em] text-neutral-100 sm:text-[32px]">
                  Seu próximo passo: {health.opportunityLabel.toLowerCase()}.
                </h2>
                <p className="mt-2 max-w-lg text-[12px] leading-6 text-neutral-400">
                  {health.recommendation}
                </p>

                <div className="mt-6 grid gap-4 border-t border-white/[0.07] pt-5 sm:grid-cols-3 sm:gap-0 sm:divide-x sm:divide-white/[0.06]">
                  <div className="sm:pr-5">
                    <p className="text-[9px] uppercase tracking-[0.12em] text-neutral-500">
                      economia mensal
                    </p>
                    <div className="mt-1 text-[16px] font-medium text-neutral-100">
                      {health.monthlySavingsCents != null ? (
                        moneyCents(health.monthlySavingsCents)
                      ) : (
                        <button
                          type="button"
                          onClick={() => setFinancialDialogOpen(true)}
                          aria-label="Definir economia mensal no perfil"
                          className="inline-flex items-center gap-1 text-accent transition hover:underline"
                        >
                          Definir <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="sm:px-5">
                    <p className="text-[9px] uppercase tracking-[0.12em] text-neutral-500">
                      meta de reserva
                    </p>
                    <div className="mt-1 text-[16px] font-medium text-neutral-100">
                      {health.emergencyFundGoalCents != null ? (
                        moneyCents(health.emergencyFundGoalCents)
                      ) : (
                        <button
                          type="button"
                          onClick={() => setFinancialDialogOpen(true)}
                          aria-label="Definir meta de reserva no perfil"
                          className="inline-flex items-center gap-1 text-accent transition hover:underline"
                        >
                          Definir <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="sm:pl-5">
                    <p className="text-[9px] uppercase tracking-[0.12em] text-neutral-500">
                      próxima aula
                    </p>
                    <p className="mt-1 truncate text-[16px] font-medium text-neutral-100">
                      {next?.title ?? "Explorar trilha"}
                    </p>
                  </div>
                </div>

                {missingMetricsHint && (
                  <p className="mt-3 text-[10px] leading-5 text-neutral-500">
                    {missingMetricsHint}{" "}
                    <button
                      type="button"
                      onClick={() => setFinancialDialogOpen(true)}
                      className="font-semibold text-accent hover:underline"
                    >
                      Completar agora
                    </button>
                  </p>
                )}

                <div className="mt-5 flex flex-wrap gap-2">
                  <Link
                    href={startHref}
                    className="btn-primary group uppercase tracking-[0.06em]"
                  >
                    COMEÇAR A ESTUDAR{" "}
                    <ArrowRight
                      className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </Link>
                  <Link href="/comecar" className="btn-secondary">
                    Ajustar meu perfil
                  </Link>
                </div>
              </>
            ) : onboardingError ? (
              <>
                <h2 className="mt-4 text-[26px] font-medium tracking-[-0.04em] text-neutral-100 sm:text-[30px]">
                  Não foi possível carregar seu plano.
                </h2>
                <p className="mt-2 max-w-lg text-[12px] leading-6 text-neutral-400">
                  Seus dados continuam salvos. Tente novamente em instantes.
                </p>
                <button type="button" onClick={() => void reload()} className="btn-primary mt-5">
                  Tentar novamente <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </>
            ) : (
              <>
                <h2 className="mt-4 text-[26px] font-medium tracking-[-0.04em] text-neutral-100 sm:text-[30px]">
                  Um plano feito a partir das suas respostas.
                </h2>
                <p className="mt-2 max-w-lg text-[12px] leading-6 text-neutral-400">
                  Responda 7 perguntas rápidas com a Fina. O servidor calcula seu ponto de partida,
                  e você chega aqui com um painel personalizado — sem números inventados.
                </p>
                <div className="mt-5 flex flex-wrap gap-2">
                  <Link href="/comecar" className="btn-primary">
                    Montar meu perfil <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  <Link href="/app/mercado-financeiro" className="btn-secondary">
                    Explorar aulas
                  </Link>
                </div>
              </>
            )}
          </div>

          <div className="relative hidden h-48 w-48 shrink-0 place-items-center sm:grid">
            <div className="absolute inset-0 rounded-full border border-accent/10" />
            <div className="absolute inset-5 rounded-full border border-accent/15" />
            <div className="absolute inset-10 rounded-full border border-accent/20" />
            <div
              className="onb-glow absolute inset-6 rounded-full bg-accent/[0.08] blur-2xl"
              aria-hidden="true"
            />
            <Fina
              pose={reveal ? "jump" : "wave"}
              size={190}
              priority
              className="relative drop-shadow-[0_18px_34px_rgba(0,0,0,0.55)]"
            />
          </div>
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-[1.08fr_0.92fr] lg:items-start">
        <section
          data-reveal-auto="up"
          className={cn(
            "dashboard-card relative overflow-hidden rounded-xl border border-white/[0.08] bg-[#111111] p-5 sm:p-6",
            reveal && "onb-enter",
          )}
          style={revealStyle(70)}
        >
          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-accent/40 to-transparent"
            aria-hidden="true"
          />
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-[13px] font-semibold text-neutral-100">Saúde financeira</h2>
              <p className="mt-1 text-[10px] text-neutral-500">
                Índice educativo · calculado no servidor
              </p>
            </div>
            <button
              type="button"
              onClick={() => setFinancialDialogOpen(true)}
              className="inline-flex items-center gap-1 text-[10px] font-medium text-neutral-500 transition hover:text-accent"
            >
              Atualizar <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
            </button>
          </div>
          {loading ? (
            <div className="mt-5 space-y-3" aria-hidden="true">
              <Skeleton className="h-6 w-28" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-5/6" />
              <Skeleton className="h-4 w-2/3" />
            </div>
          ) : health ? (
            <FinancialHealthPanel
              health={health}
              showRecommendation={false}
              collapsibleFactors
              className="mt-5"
            />
          ) : onboardingError ? (
            <div className="mt-5 rounded-lg border border-amber-400/20 bg-amber-400/[0.06] px-4 py-5 text-[11px] leading-5 text-neutral-300">
              Não foi possível carregar seu índice agora. Seus dados continuam salvos.
              <button
                type="button"
                onClick={() => void reload()}
                className="mt-2 block font-semibold text-accent hover:underline"
              >
                Tentar novamente
              </button>
            </div>
          ) : (
            <div className="mt-5 rounded-lg border border-white/[0.07] bg-white/[0.02] px-4 py-5 text-[11px] leading-5 text-neutral-400">
              Seu índice aparece aqui depois do onboarding. Ele usa reserva, dívidas, capacidade de
              poupança e despesas essenciais — e só considera o que você respondeu.
            </div>
          )}

          {goals && goals.total > 0 ? (
            <div className="mt-5 border-t border-white/[0.07] pt-4">
              <div className="flex items-center justify-between gap-3">
                <p className="flex items-center gap-1.5 text-[11px] font-semibold text-neutral-100">
                  <Target className="h-3.5 w-3.5 text-accent" /> Metas financeiras
                </p>
                <Link href="/app/metas" className="text-[10px] font-medium text-accent hover:underline">
                  Ver metas
                </Link>
              </div>
              <p className="mt-1 text-[10px] text-neutral-500">
                {money(goals.currentAmount)} de {money(goals.targetAmount)} · {goals.completed} concluídas
              </p>
              <ProgressBar value={goals.progressPercent} className="mt-2" />
            </div>
          ) : null}
        </section>

        <section
          data-reveal-auto="up"
          className={cn(
            "dashboard-card flex flex-col rounded-xl border border-white/[0.08] bg-[#111111] p-5 sm:p-6",
            reveal && "onb-enter",
          )}
          style={revealStyle(140)}
        >
          <div className="flex items-center justify-between">
            <h2 className="text-[13px] font-semibold text-neutral-100">Seu progresso</h2>
            <Link
              href="/app/progresso"
              className="text-[10px] font-medium text-neutral-500 transition hover:text-accent"
            >
              Ver detalhes
            </Link>
          </div>

          {loading ? (
            <div className="mt-5 space-y-4" aria-hidden="true">
              <div className="flex items-center gap-4">
                <Skeleton className="h-14 w-14 rounded-xl" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-3 w-36" />
                  <Skeleton className="h-2 w-full" />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3 border-t border-white/[0.07] pt-4">
                <Skeleton className="h-8 w-full" />
                <Skeleton className="h-8 w-full" />
                <Skeleton className="h-8 w-full" />
              </div>
            </div>
          ) : (
            <>
              <div className="mt-5 flex items-center gap-4">
                <div className="grid h-14 w-14 place-items-center rounded-xl border border-accent/20 bg-accent/[0.08]">
                  <span className="text-[11px] font-semibold text-accent">
                    {String(gamification?.level.number ?? 1).padStart(2, "0")}
                  </span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[12px] font-medium text-neutral-200">
                    {gamification?.level.name ?? "Curioso"}
                  </p>
                  <p className="mt-0.5 text-[10px] text-neutral-500">
                    {gamification
                      ? `${gamification.xp.toLocaleString("pt-BR")} / ${gamification.xpToNextLevel.toLocaleString("pt-BR")} XP`
                      : "0 XP"}
                  </p>
                  <ProgressBar value={gamification?.progressPercent ?? 0} className="mt-2" />
                </div>
              </div>

              <div className="mt-5 grid grid-cols-3 divide-x divide-white/[0.07] border-t border-white/[0.07] pt-4 text-center">
                <div>
                  <p className="text-[16px] font-medium text-neutral-100">
                    {progress?.completedLessons ?? 0}
                  </p>
                  <p className="mt-0.5 text-[9px] uppercase tracking-[0.12em] text-neutral-500">
                    missões
                  </p>
                </div>
                <div>
                  <p className="text-[16px] font-medium text-neutral-100">
                    {progress?.quizAverage ?? 0}%
                  </p>
                  <p className="mt-0.5 text-[9px] uppercase tracking-[0.12em] text-neutral-500">
                    quiz médio
                  </p>
                </div>
                <div>
                  <p className="text-[16px] font-medium text-neutral-100">
                    {gamification?.achievementsUnlocked ?? 0}
                  </p>
                  <p className="mt-0.5 text-[9px] uppercase tracking-[0.12em] text-neutral-500">
                    conquistas
                  </p>
                </div>
              </div>

              {gamification && (
                <div className="mt-4 rounded-lg border border-white/[0.06] bg-white/[0.02] p-3">
                  <div className="flex items-center gap-1.5 text-[9px] font-semibold uppercase tracking-[0.12em] text-neutral-500">
                    <Trophy className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                    Próxima conquista
                  </div>
                  {nextAchievement ? (
                    <div className="mt-1.5 flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-[11px] font-medium text-neutral-200">
                          {nextAchievement.name}
                        </p>
                        <p className="mt-0.5 line-clamp-2 text-[10px] leading-4 text-neutral-500">
                          {nextAchievement.description}
                        </p>
                      </div>
                      {nextAchievement.xpReward > 0 && (
                        <span className="shrink-0 rounded border border-accent/20 bg-accent/[0.06] px-1.5 py-0.5 text-[9px] font-semibold text-accent">
                          +{nextAchievement.xpReward} XP
                        </span>
                      )}
                    </div>
                  ) : (
                    <p className="mt-1.5 text-[10px] text-neutral-500">
                      Todas as conquistas desbloqueadas.
                    </p>
                  )}
                  <div className="mt-2 flex items-center justify-between text-[9px] text-neutral-600">
                    <span>
                      {gamification.achievementsUnlocked}/{gamification.achievementsTotal} desbloqueadas
                    </span>
                    <Link href="/app/progresso" className="font-semibold text-accent hover:underline">
                      Ver todas
                    </Link>
                  </div>
                </div>
              )}

              <div className="mt-3 rounded-lg border border-white/[0.06] bg-white/[0.02] p-3">
                <div className="flex items-center gap-1.5 text-[9px] font-semibold uppercase tracking-[0.12em] text-neutral-500">
                  <Flame className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                  Últimas atividades
                </div>
                {recentActivity.length > 0 ? (
                  <ul className="mt-2 space-y-1.5">
                    {recentActivity.map((activity) => (
                      <li key={activity.lessonId}>
                        <Link
                          href={`/app/aprender/aula/${activity.lessonSlug}`}
                          className="group flex items-center justify-between gap-2 text-[10px]"
                        >
                          <span className="truncate text-neutral-300 transition group-hover:text-accent">
                            {activity.lessonTitle}
                          </span>
                          <span className="shrink-0 text-[9px] text-neutral-600">
                            {relativeTime(activity.completedAt)}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-2 text-[10px] leading-4 text-neutral-500">
                    Sua primeira aula concluída aparece aqui. Comece pela missão abaixo.
                  </p>
                )}
              </div>

              <div className="mt-auto grid grid-cols-2 gap-2 border-t border-white/[0.07] pt-3 text-[10px]">
                <span className="inline-flex items-center gap-1.5 text-neutral-500">
                  <Flame className="h-3 w-3 text-accent" aria-hidden="true" />
                  {dayCount(streak.current)} de sequência
                </span>
                <span className="justify-self-end inline-flex items-center gap-1.5 text-neutral-500">
                  <Ticket className="h-3 w-3 text-accent" aria-hidden="true" />
                  {fichas !== null ? `${fichas}${fichasMax !== null ? ` de ${fichasMax}` : ""}` : "—"} fichas
                </span>
              </div>
            </>
          )}
        </section>
      </div>

      {learning && (
        <section
          data-reveal-auto="up"
          className="dashboard-card rounded-xl border border-white/[0.08] bg-[#111111] p-5 sm:p-6"
          style={revealStyle(315)}
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-[13px] font-semibold text-neutral-100">Aprendizagem</h2>
              <p className="mt-1 text-[10px] text-neutral-500">
                {learning.track.completedLessons} de {learning.track.totalLessons} aulas ·{" "}
                {learning.mastery.mastered} conceitos dominados · {learning.mastery.needsReview} para revisar
              </p>
            </div>
            <Link href="/app/progresso" className="text-[10px] font-medium text-accent hover:underline">
              Ver histórico
            </Link>
          </div>

          <div className="mt-4 rounded-lg border border-accent/20 bg-accent/[0.04] p-4">
            <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-accent">
              {learning.nextActivity.type === "REVIEW"
                ? "Revisão recomendada"
                : learning.nextActivity.type === "PRACTICE"
                  ? "Prática recomendada"
                  : "Próxima atividade"}
            </p>
            <p className="mt-1.5 text-[14px] font-medium text-neutral-100">
              {learning.nextActivity.title}
            </p>
            <p className="mt-1 text-[11px] leading-5 text-neutral-400">
              {learning.nextActivity.reason}
            </p>
            <Link href={learning.nextActivity.href} className="btn-primary mt-3 text-[10px]">
              Continuar <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {(learning.reviews.length > 0 || learning.concepts.length > 0) && (
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="rounded-lg border border-white/[0.06] bg-white/[0.02] p-3">
                <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-neutral-500">
                  Precisa de reforço
                </p>
                {learning.reviews.length > 0 ? (
                  <ul className="mt-2 space-y-2">
                    {learning.reviews.slice(0, 3).map((review) => (
                      <li key={review.key} className="text-[10px]">
                        <div className="flex items-start justify-between gap-2">
                          <Link
                            href={`/app/aprender/aula/${review.lessonSlug}`}
                            className="font-medium text-neutral-200 hover:text-accent"
                          >
                            {review.label}
                          </Link>
                          <button
                            type="button"
                            onClick={() => void snoozeRecommendation(review.key)}
                            className="shrink-0 text-[9px] text-neutral-500 hover:text-accent"
                          >
                            adiar 7d
                          </button>
                        </div>
                        <p className="mt-0.5 text-neutral-500">
                          domínio {review.masteryPercent}% · {review.reason}
                        </p>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-2 text-[10px] text-neutral-500">
                    Nenhum conceito com baixo domínio agora.
                  </p>
                )}
              </div>

              <div className="rounded-lg border border-white/[0.06] bg-white/[0.02] p-3">
                <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-neutral-500">
                  Conceitos
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {learning.concepts.slice(0, 6).map((concept) => (
                    <span
                      key={concept.conceptKey}
                      className={cn(
                        "rounded border px-1.5 py-0.5 text-[9px]",
                        concept.status === "MASTERED"
                          ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-300"
                          : concept.status === "NEEDS_REVIEW"
                            ? "border-amber-500/25 bg-amber-500/10 text-amber-200"
                            : "border-white/10 bg-white/[0.03] text-neutral-400",
                      )}
                    >
                      {concept.label} · {concept.masteryPercent}%
                    </span>
                  ))}
                  {learning.concepts.length === 0 && (
                    <span className="text-[10px] text-neutral-500">
                      Faça um quiz para começar a medir domínio.
                    </span>
                  )}
                </div>
              </div>
            </div>
          )}
        </section>
      )}

      <div className="grid gap-5 lg:grid-cols-[1.08fr_0.92fr]">
        <section
          data-reveal-auto="up"
          className="dashboard-card group flex flex-col rounded-xl border border-white/[0.08] bg-[#111111] p-5 sm:p-6"
          style={revealStyle(210)}
        >
          <div className="flex items-start gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-accent/20 bg-accent/[0.07] text-accent">
              <BookOpen className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="text-[13px] font-semibold text-neutral-100">Próxima missão</h2>
              <p className="mt-1 text-[10px] text-neutral-500">Continue de onde parou</p>
            </div>
            {next && (
              <span className="pill shrink-0 text-[9px]">
                <Clock3 className="h-3 w-3 text-accent" aria-hidden="true" />
                {next.estimatedMin} min
              </span>
            )}
          </div>

          {loading ? (
            <div className="mt-5 space-y-3" aria-hidden="true">
              <Skeleton className="h-3 w-1/2" />
              <Skeleton className="h-7 w-2/3" />
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="mt-2 h-10 w-40" />
            </div>
          ) : next ? (
            <div className="mt-5 flex flex-1 flex-col">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-neutral-500">
                {next.categoryName ?? "Trilha"} · {next.moduleTitle ?? "Aula"}
              </p>
              <h3 className="mt-2 text-[23px] font-medium tracking-[-0.035em] text-neutral-100">
                {next.title}
              </h3>
              <p className="mt-2 text-[11px] leading-5 text-neutral-400">
                Entenda o conceito antes de avançar. Uma aula curta, direta e sem promessas.
              </p>
              <Link
                href={startHref}
                className="btn-primary mt-auto w-full sm:w-auto"
              >
                Continuar missão
                <ArrowRight
                  className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
            </div>
          ) : (
            <div className="mt-5 flex flex-1 flex-col">
              <h3 className="text-[20px] font-medium tracking-[-0.03em] text-neutral-100">
                Você concluiu as aulas disponíveis.
              </h3>
              <p className="mt-2 text-[11px] leading-5 text-neutral-400">
                Revise um quiz, salve uma simulação ou explore os artigos da biblioteca.
              </p>
              <div className="mt-auto flex flex-wrap gap-2 pt-4">
                <Link href="/app/simulador" className="btn-primary">
                  Simulador
                </Link>
                <Link href="/app/biblioteca" className="btn-secondary">
                  Biblioteca
                </Link>
              </div>
            </div>
          )}
        </section>

        <section
          data-reveal-auto="up"
          className="dashboard-card flex flex-col rounded-xl border border-white/[0.08] bg-[#111111] p-5 sm:p-6"
          style={revealStyle(280)}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-[13px] font-semibold text-neutral-100">Mercado agora</h2>
              <p className="mt-1 text-[10px] text-neutral-500">Bitcoin · dados informativos</p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => void loadMarket()}
                disabled={marketLoading}
                aria-label="Atualizar cotação do Bitcoin"
                className="grid h-7 w-7 place-items-center rounded-md text-neutral-500 transition hover:bg-white/[0.05] hover:text-accent disabled:cursor-wait disabled:opacity-60"
              >
                <RefreshCw
                  className={cn("h-3.5 w-3.5", marketLoading && "animate-spin motion-reduce:animate-none")}
                  aria-hidden="true"
                />
              </button>
              <Link
                href="/app/bitcoin"
                className="text-[10px] font-medium text-neutral-500 transition hover:text-accent"
              >
                Ver módulo
              </Link>
            </div>
          </div>

          {marketLoading && !market ? (
            <div className="mt-5 space-y-2" aria-hidden="true">
              <Skeleton className="h-8 w-2/3" />
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="mt-3 h-14 w-full" />
            </div>
          ) : !market || market.status === "UNAVAILABLE" ? (
            <div className="mt-4 flex flex-1 flex-col justify-between gap-4 rounded-xl border border-white/[0.06] bg-white/[0.02] p-4">
              <div className="flex items-start gap-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-white/[0.07] bg-white/[0.03] text-neutral-500">
                  <CloudOff className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-[11px] font-medium text-neutral-300">Mercado indisponível</p>
                  <p className="mt-1 text-[10px] leading-4 text-neutral-500">
                    O provedor não respondeu agora. O conteúdo educativo continua disponível no
                    módulo Bitcoin.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void loadMarket()}
                disabled={marketLoading}
                className="inline-flex items-center gap-1.5 self-start text-[10px] font-semibold text-accent transition hover:underline disabled:cursor-wait disabled:opacity-60"
              >
                <RefreshCw className="h-3 w-3" aria-hidden="true" /> Tentar novamente
              </button>
            </div>
          ) : (
            <div className="mt-4 flex flex-1 flex-col">
              <div className="flex items-end justify-between gap-4">
                <div>
                  <div className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.12em] text-neutral-500">
                    <Bitcoin className="h-3.5 w-3.5 text-accent" aria-hidden="true" /> BTC
                    {market.status === "STALE" && (
                      <span className="rounded border border-white/10 px-1 py-0.5 text-[8px] normal-case tracking-normal text-neutral-500">
                        cache
                      </span>
                    )}
                  </div>
                  <p className="mt-2 text-[27px] font-medium tracking-[-0.035em] text-neutral-100">
                    {market.priceUsd != null ? usd(market.priceUsd) : "—"}
                  </p>
                  <p className="mt-1 text-[11px] text-neutral-500">
                    {market.priceBrl != null ? money(market.priceBrl) : "BRL indisponível"}
                  </p>
                </div>
                <span
                  className={cn(
                    "inline-flex items-center gap-1 text-[12px] font-medium",
                    positive ? "text-emerald-400" : "text-red-400",
                  )}
                >
                  {positive ? (
                    <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <TrendingDown className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  {market.change24hPercent != null
                    ? signedPercent(market.change24hPercent)
                    : "—"}
                </span>
              </div>

              <Sparkline points={market.chart24h} className="mt-4 h-16 w-full" />

              <div className="mt-4 grid grid-cols-2 gap-3 border-t border-white/[0.07] pt-4 text-[11px]">
                <div>
                  <p className="text-[9px] uppercase tracking-[0.12em] text-neutral-500">
                    capitalização
                  </p>
                  <p className="mt-1 text-neutral-300">
                    {market.marketCapUsd != null ? compactUsd(market.marketCapUsd) : "—"}
                  </p>
                </div>
                <div>
                  <p className="text-[9px] uppercase tracking-[0.12em] text-neutral-500">
                    volume 24h
                  </p>
                  <p className="mt-1 text-neutral-300">
                    {market.volume24hUsd != null ? compactUsd(market.volume24hUsd) : "—"}
                  </p>
                </div>
              </div>
              <p className="mt-auto pt-4 text-[9px] text-neutral-600">
                Atualizado {relativeTime(market.updatedAt)} · {market.source}
              </p>
            </div>
          )}
        </section>
      </div>

      <section
        data-reveal-auto="up"
        className="dashboard-card rounded-xl border border-white/[0.08] bg-[#111111] p-5 sm:p-6"
        style={revealStyle(350)}
      >
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-[13px] font-semibold text-neutral-100">Sua trilha</h2>
            <p className="mt-1 text-[10px] text-neutral-500">
              {timeline.length > 0
                ? `${timeline.length} trilhas · ${trailCompleted}/${trailLessons} aulas`
                : "Timeline do catálogo · progresso real"}
            </p>
          </div>
          <Link
            href="/app/progresso"
            className="inline-flex items-center gap-1 text-[10px] font-medium text-neutral-500 transition hover:text-accent"
          >
            <Target className="h-3.5 w-3.5" aria-hidden="true" /> Ver progresso
          </Link>
        </div>

        {loading ? (
          <div className="mt-5 space-y-3" aria-hidden="true">
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-9 w-full" />
          </div>
        ) : timeline.length === 0 ? (
          <p className="mt-4 text-[11px] text-neutral-500">
            O catálogo aparece aqui assim que a primeira trilha for carregada.
          </p>
        ) : (
          <ol data-stagger-auto className="mt-4 space-y-1">
            {timeline.map((item, index) => {
              const Icon = TRAIL_ICONS[index % TRAIL_ICONS.length];
              return (
                <li
                  key={item.id}
                  className="group flex items-center gap-3 rounded-lg px-2 py-2 transition hover:bg-white/[0.03]"
                >
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-white/[0.07] bg-white/[0.03] text-neutral-500 transition group-hover:border-accent/20 group-hover:text-accent">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-3">
                      <p className="truncate text-[12px] font-medium text-neutral-200">
                        {item.name}
                      </p>
                      <span className="shrink-0 text-[10px] tabular-nums text-neutral-500">
                        {item.percent}%
                      </span>
                    </div>
                    <div className="mt-1.5 flex items-center gap-2">
                      <ProgressBar value={item.percent} className="flex-1" />
                      <span className="shrink-0 text-[9px] tabular-nums text-neutral-600">
                        {item.completedLessons}/{item.totalLessons}
                      </span>
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </section>

      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[11px] text-neutral-500">
        <Link
          href="/app/mercado-financeiro"
          className="inline-flex items-center gap-1.5 transition hover:text-accent"
        >
          <BookOpen className="h-3.5 w-3.5 text-accent" aria-hidden="true" /> Mercado financeiro
        </Link>
        <Link
          href="/app/bitcoin"
          className="inline-flex items-center gap-1.5 transition hover:text-accent"
        >
          <Bitcoin className="h-3.5 w-3.5 text-accent" aria-hidden="true" /> Bitcoin
        </Link>
        <Link
          href="/app/progresso"
          className="inline-flex items-center gap-1.5 transition hover:text-accent"
        >
          <Target className="h-3.5 w-3.5 text-accent" aria-hidden="true" /> Progresso
        </Link>
        <Link
          href="/app/perfil"
          className="inline-flex items-center gap-1.5 transition hover:text-accent"
        >
          <Trophy className="h-3.5 w-3.5 text-accent" aria-hidden="true" /> Perfil
        </Link>
      </div>

      <Disclaimer className="text-[10px]" />

      {financialDialogOpen && (
        <FinancialDataDialog
          open
          initialSavings={onboarding?.answers?.savingsCapacityCents ?? null}
          initialExpenses={onboarding?.answers?.essentialExpensesCents ?? null}
          onSave={saveFinancials}
          onClose={closeFinancialDialog}
        />
      )}
    </div>
  );
}
