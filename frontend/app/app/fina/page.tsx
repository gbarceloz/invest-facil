"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  BookOpen,
  Check,
  ChevronDown,
  Loader2,
  MessageCircle,
  Plus,
  RefreshCw,
  Send,
  Sparkles,
  Target,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { Fina } from "@/components/onboarding/fina";
import { Alert, Spinner } from "@/components/ui";
import { api, ApiError } from "@/lib/api";
import { cn } from "@/lib/format";
import type {
  FinaChatResponse,
  FinaConversationDetail,
  FinaInsight,
  FinaMessage,
  FinaOverview,
  FinaPreferences,
  FinaRefreshResponse,
} from "@/lib/types";

const SUGGESTIONS = [
  "Como está minha evolução?",
  "Como estão meus aportes?",
  "Qual comportamento você percebeu nos meus investimentos?",
  "Estou diversificando minha carteira?",
  "O que significa volatilidade?",
  "Qual módulo devo estudar agora?",
];

const brl = (value: number | null | undefined) =>
  (value ?? 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const shortDate = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" }) : "—";

function errorMessage(error: unknown) {
  if (error instanceof ApiError) return error.message;
  return "Não foi possível falar com a Fina agora. Tente novamente.";
}

function InsightCard({
  insight,
  onRead,
}: {
  insight: FinaInsight;
  onRead: (id: string) => void;
}) {
  const tone =
    insight.severity === "ATTENTION"
      ? {
          border: "border-amber-400/25",
          bg: "bg-amber-400/[0.045]",
          icon: <AlertTriangle className="h-4 w-4 text-amber-300" />,
          badge: "text-amber-200 border-amber-400/25 bg-amber-400/10",
          label: "Atenção",
        }
      : insight.severity === "POSITIVE"
        ? {
            border: "border-emerald-400/25",
            bg: "bg-emerald-400/[0.04]",
            icon: <TrendingUp className="h-4 w-4 text-emerald-300" />,
            badge: "text-emerald-200 border-emerald-400/25 bg-emerald-400/10",
            label: "Positivo",
          }
        : {
            border: "border-sky-400/20",
            bg: "bg-sky-400/[0.035]",
            icon: <Sparkles className="h-4 w-4 text-sky-300" />,
            badge: "text-sky-200 border-sky-400/20 bg-sky-400/10",
            label: "Educativo",
          };
  const unread = insight.status === "NEW";
  return (
    <article
      className={cn(
        "rounded-xl border p-3.5 transition",
        tone.border,
        tone.bg,
        unread && "shadow-[inset_3px_0_0_0_rgba(250,204,21,0.8)]",
      )}
    >
      <div className="flex items-start gap-2.5">
        <div className="mt-0.5 shrink-0">{tone.icon}</div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h4 className="text-[13px] font-bold text-neutral-100">{insight.title}</h4>
            <span className={cn("rounded border px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider", tone.badge)}>
              {tone.label}
            </span>
            {unread && <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-label="Não lido" />}
          </div>
          <p className="mt-1.5 whitespace-pre-wrap text-[12px] leading-5 text-neutral-300">{insight.body}</p>
          <div className="mt-2 flex items-center justify-between gap-2">
            <span className="text-[10px] text-neutral-500">{shortDate(insight.generatedAt)}</span>
            {unread ? (
              <button
                type="button"
                onClick={() => onRead(insight.id)}
                className="text-[10px] font-semibold text-accent hover:underline"
              >
                Marcar como lido
              </button>
            ) : (
              <span className="inline-flex items-center gap-1 text-[10px] text-neutral-500">
                <Check className="h-3 w-3" /> lido
              </span>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

export default function FinaPage() {
  const [overview, setOverview] = useState<FinaOverview | null>(null);
  const [messages, setMessages] = useState<FinaMessage[]>([]);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<"ALL" | "UNREAD">("ALL");
  const hydrated = useRef(false);
  const messagesEnd = useRef<HTMLDivElement | null>(null);

  const loadConversation = useCallback(async (id: string) => {
    try {
      const detail = await api.get<FinaConversationDetail>(`/api/v1/fina/conversations/${id}`);
      setConversationId(id);
      setMessages(detail.messages);
      setError(null);
    } catch (err) {
      setError(errorMessage(err));
    }
  }, []);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.get<FinaOverview>("/api/v1/fina/overview");
      setOverview(data);
      if (!hydrated.current) {
        hydrated.current = true;
        const latest = data.conversations[0];
        if (latest) {
          await loadConversation(latest.id);
        }
      }
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [loadConversation]);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  useEffect(() => {
    messagesEnd.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, sending]);

  async function send(content?: string) {
    const text = (content ?? input).trim();
    if (!text || sending) return;
    const optimistic: FinaMessage = {
      id: `temp-${Date.now()}`,
      role: "USER",
      content: text,
      createdAt: new Date().toISOString(),
    };
    setMessages((current) => [...current, optimistic]);
    setInput("");
    setSending(true);
    setError(null);
    try {
      const response = await api.post<FinaChatResponse>("/api/v1/fina/chat", {
        message: text,
        conversationId,
      });
      setMessages((current) => [
        ...current.filter((message) => message.id !== optimistic.id),
        response.userMessage,
        response.message,
      ]);
      setConversationId(response.conversationId);
      const refreshed = await api.get<FinaOverview>("/api/v1/fina/overview");
      setOverview(refreshed);
    } catch (err) {
      setMessages((current) => current.filter((message) => message.id !== optimistic.id));
      setError(errorMessage(err));
    } finally {
      setSending(false);
    }
  }

  async function markRead(id: string) {
    try {
      await api.post<FinaInsight>(`/api/v1/fina/insights/${id}/read`);
      setOverview((current) =>
        current
          ? {
              ...current,
              unreadInsights: Math.max(0, current.unreadInsights - 1),
              insights: current.insights.map((insight) =>
                insight.id === id ? { ...insight, status: "READ", readAt: new Date().toISOString() } : insight,
              ),
            }
          : current,
      );
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  async function markAllRead() {
    try {
      await api.post<{ marked: number }>("/api/v1/fina/insights/read-all");
      setOverview((current) =>
        current
          ? {
              ...current,
              unreadInsights: 0,
              insights: current.insights.map((insight) => ({
                ...insight,
                status: "READ",
                readAt: insight.readAt ?? new Date().toISOString(),
              })),
            }
          : current,
      );
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  async function refreshInsights() {
    setRefreshing(true);
    setError(null);
    try {
      const response = await api.post<FinaRefreshResponse>("/api/v1/fina/insights/refresh");
      setOverview((current) =>
        current
          ? { ...current, insights: response.insights, unreadInsights: response.unreadInsights }
          : current,
      );
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setRefreshing(false);
    }
  }

  async function updatePreferences(patch: Partial<FinaPreferences>) {
    if (!overview || savingPrefs) return;
    const next = { ...overview.preferences, ...patch };
    setSavingPrefs(true);
    setOverview({ ...overview, preferences: next });
    try {
      const saved = await api.put<FinaPreferences>("/api/v1/fina/preferences", {
        proactiveInsights: next.proactiveInsights,
        pushEnabled: next.pushEnabled,
        frequency: next.frequency,
      });
      setOverview((current) => (current ? { ...current, preferences: saved } : current));
    } catch (err) {
      setOverview((current) =>
        current ? { ...current, preferences: overview.preferences } : current,
      );
      setError(errorMessage(err));
    } finally {
      setSavingPrefs(false);
    }
  }

  const insights = (overview?.insights ?? []).filter(
    (insight) => filter === "ALL" || insight.status === "NEW",
  );

  if (loading && !overview) {
    return (
      <main className="container-page py-10">
        <Spinner label="Abrindo a Fina" />
      </main>
    );
  }

  return (
    <main className="container-page py-6 lg:py-8">
      <header className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="relative grid h-16 w-16 place-items-center rounded-2xl border border-accent/20 bg-[#121212] p-1.5">
            <span className="absolute inset-x-2 bottom-1 h-7 rounded-full bg-accent/15 blur-xl" aria-hidden="true" />
            <Fina pose="wave" size={52} priority />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-extrabold tracking-tight text-neutral-50">Fina</h1>
              <span className="rounded border border-emerald-400/20 bg-emerald-400/10 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-emerald-300">
                online
              </span>
            </div>
            <p className="mt-0.5 text-sm text-neutral-400">
              Sua assistente financeira. Contexto da sua jornada, sem julgamentos.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/app/metas" className="btn-secondary px-3 py-2 text-xs">
            <Target className="h-4 w-4" /> Metas
          </Link>
          <Link href="/app/paper" className="btn-secondary px-3 py-2 text-xs">
            <Wallet className="h-4 w-4" /> Simulação
          </Link>
        </div>
      </header>

      {error && (
        <Alert tone="error" className="mb-4">
          {error}
        </Alert>
      )}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
        <section className="card flex min-h-[640px] flex-col overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-4 py-3">
            <div className="flex items-center gap-2">
              <MessageCircle className="h-4 w-4 text-accent" />
              <h2 className="text-[13px] font-bold text-neutral-100">Conversa</h2>
              {overview && overview.conversations.length > 0 && (
                <div className="relative ml-1">
                  <select
                    aria-label="Selecionar conversa"
                    value={conversationId ?? ""}
                    onChange={(event) => {
                      if (event.target.value) {
                        void loadConversation(event.target.value);
                      } else {
                        setConversationId(null);
                        setMessages([]);
                      }
                    }}
                    className="max-w-[180px] appearance-none rounded-md border border-white/10 bg-[#0d0d0d] py-1 pl-2 pr-7 text-[11px] text-neutral-300 outline-none focus:border-accent/40"
                  >
                    <option value="">Nova conversa</option>
                    {overview.conversations.map((conversation) => (
                      <option key={conversation.id} value={conversation.id}>
                        {conversation.title}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-2 top-1.5 h-3.5 w-3.5 text-neutral-500" />
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => {
                setConversationId(null);
                setMessages([]);
                setInput("");
              }}
              className="btn-ghost px-2.5 py-1.5 text-[11px]"
            >
              <Plus className="h-3.5 w-3.5" /> Nova conversa
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-4 py-4">
            {messages.length === 0 && !sending ? (
              <div className="flex h-full flex-col items-center justify-center px-2 text-center">
                <Fina pose="coin" size={120} />
                <h3 className="mt-4 text-lg font-extrabold text-neutral-50">
                  Oi, eu sou a Fina.
                </h3>
                <p className="mt-2 max-w-md text-sm leading-6 text-neutral-400">
                  Posso olhar sua jornada no Invest Fácil: aportes, metas, carteira
                  simulada, aprendizagem e os insights que já gerei. Se eu não tiver
                  dados suficientes, vou dizer com clareza.
                </p>
                <div className="mt-5 grid w-full max-w-lg gap-2 sm:grid-cols-2">
                  {SUGGESTIONS.slice(0, 4).map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={() => void send(suggestion)}
                      className="rounded-lg border border-white/[0.08] bg-[#151515] px-3 py-2.5 text-left text-[11px] font-medium text-neutral-300 transition hover:border-accent/30 hover:text-neutral-50"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {messages.map((message) =>
                  message.role === "USER" ? (
                    <div key={message.id} className="flex justify-end">
                      <div className="max-w-[82%] rounded-2xl rounded-br-md bg-accent px-4 py-2.5 text-[13px] leading-5 text-ink-950">
                        {message.content}
                      </div>
                    </div>
                  ) : (
                    <div key={message.id} className="flex items-start gap-2.5">
                      <div className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-xl border border-accent/15 bg-[#121212] p-1">
                        <Fina pose="book" size={26} animated={false} />
                      </div>
                      <div className="max-w-[86%] whitespace-pre-wrap rounded-2xl rounded-tl-md border border-white/[0.08] bg-[#141414] px-4 py-3 text-[13px] leading-6 text-neutral-200">
                        {message.content}
                      </div>
                    </div>
                  ),
                )}
                {sending && (
                  <div className="flex items-center gap-2.5 text-[12px] text-neutral-500" role="status">
                    <div className="grid h-8 w-8 place-items-center rounded-xl border border-accent/15 bg-[#121212] p-1">
                      <Fina pose="book" size={26} animated={false} />
                    </div>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent" />
                      A Fina está organizando o contexto…
                    </span>
                  </div>
                )}
                <div ref={messagesEnd} />
              </div>
            )}
          </div>

          <div className="border-t border-white/[0.07] p-3">
            <div className="flex items-end gap-2 rounded-xl border border-white/10 bg-[#0d0d0d] p-2 focus-within:border-accent/35">
              <textarea
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    void send();
                  }
                }}
                rows={1}
                maxLength={2000}
                placeholder="Pergunte sobre seus aportes, sua carteira, uma aula…"
                aria-label="Mensagem para a Fina"
                className="max-h-32 min-h-[38px] flex-1 resize-none bg-transparent px-2 py-2 text-[13px] text-neutral-100 outline-none placeholder:text-neutral-600"
              />
              <button
                type="button"
                onClick={() => void send()}
                disabled={sending || !input.trim()}
                className="btn-primary h-9 w-9 shrink-0 rounded-lg p-0"
                aria-label="Enviar mensagem"
              >
                {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              </button>
            </div>
            <p className="mt-2 text-center text-[9px] leading-4 text-neutral-600">
              A Fina é educacional. Não executa ordens, não garante retornos e não substitui
              uma recomendação profissional.
            </p>
          </div>
        </section>

        <aside className="space-y-4">
          <section className="card p-4">
            <div className="flex items-center justify-between">
              <h2 className="text-[12px] font-bold uppercase tracking-[0.14em] text-neutral-400">
                Sua jornada
              </h2>
              <Link href="/app/progresso" className="text-[10px] font-semibold text-accent hover:underline">
                ver progresso
              </Link>
            </div>
            {overview && !overview.profile.hasProfile && (
              <Link
                href="/comecar"
                className="mt-3 flex items-center justify-between rounded-lg border border-accent/20 bg-accent/[0.06] px-3 py-2.5 text-[11px] text-accent transition hover:bg-accent/[0.1]"
              >
                Completar perfil financeiro <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            )}
            <div className="mt-3 grid grid-cols-2 gap-2">
              <div className="rounded-lg border border-white/[0.07] bg-[#151515] p-3">
                <div className="flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-wider text-neutral-500">
                  <Target className="h-3 w-3 text-accent" /> Aportes 90d
                </div>
                <div className="mt-1.5 text-lg font-extrabold text-neutral-50">
                  {overview?.goals.contributions90d ?? 0}
                </div>
                <div className="text-[10px] text-neutral-500">
                  {brl(overview?.goals.contributed90d)} em {overview?.goals.contributionMonths90d ?? 0} mês(es)
                </div>
              </div>
              <div className="rounded-lg border border-white/[0.07] bg-[#151515] p-3">
                <div className="flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-wider text-neutral-500">
                  <Sparkles className="h-3 w-3 text-accent" /> Metas
                </div>
                <div className="mt-1.5 text-lg font-extrabold text-neutral-50">
                  {overview?.goals.progressPercent ?? 0}%
                </div>
                <div className="text-[10px] text-neutral-500">
                  {overview?.goals.active ?? 0} ativa(s) de {overview?.goals.total ?? 0}
                </div>
              </div>
              <div className="rounded-lg border border-white/[0.07] bg-[#151515] p-3">
                <div className="flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-wider text-neutral-500">
                  <Wallet className="h-3 w-3 text-accent" /> Simulação
                </div>
                <div className="mt-1.5 text-lg font-extrabold text-neutral-50">
                  {overview?.paper.positions ?? 0}
                </div>
                <div className="text-[10px] text-neutral-500">
                  {brl(overview?.paper.equityAtCost)} ao custo
                </div>
              </div>
              <div className="rounded-lg border border-white/[0.07] bg-[#151515] p-3">
                <div className="flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-wider text-neutral-500">
                  <BookOpen className="h-3 w-3 text-accent" /> Aulas
                </div>
                <div className="mt-1.5 text-lg font-extrabold text-neutral-50">
                  {overview?.learning.completedLessons ?? 0}/{overview?.learning.totalLessons ?? 0}
                </div>
                <div className="text-[10px] text-neutral-500">
                  {overview?.learning.percent ?? 0}% da trilha
                </div>
              </div>
            </div>
            {overview?.goals.lastContributionAt && (
              <p className="mt-3 text-[10px] text-neutral-500">
                Último aporte registrado em {shortDate(overview.goals.lastContributionAt)}.
              </p>
            )}
          </section>

          <section className="card p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Bell className="h-4 w-4 text-accent" />
                <h2 className="text-[12px] font-bold uppercase tracking-[0.14em] text-neutral-400">
                  Insights
                </h2>
                {(overview?.unreadInsights ?? 0) > 0 && (
                  <span className="rounded-full bg-accent px-1.5 py-0.5 text-[9px] font-extrabold text-ink-950">
                    {overview?.unreadInsights}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => void refreshInsights()}
                disabled={refreshing}
                className="grid h-7 w-7 place-items-center rounded-md text-neutral-500 transition hover:bg-white/[0.05] hover:text-neutral-200 disabled:opacity-50"
                aria-label="Atualizar análise"
                title="Atualizar análise"
              >
                <RefreshCw className={cn("h-3.5 w-3.5", refreshing && "animate-spin")} />
              </button>
            </div>

            <div className="mt-3 flex gap-1 rounded-lg border border-white/[0.07] bg-[#0d0d0d] p-1">
              {(["ALL", "UNREAD"] as const).map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setFilter(value)}
                  className={cn(
                    "flex-1 rounded-md px-2 py-1.5 text-[10px] font-semibold transition",
                    filter === value
                      ? "bg-white/[0.07] text-neutral-100"
                      : "text-neutral-500 hover:text-neutral-300",
                  )}
                >
                  {value === "ALL" ? "Todos" : "Não lidos"}
                </button>
              ))}
            </div>

            <div className="mt-3 space-y-2.5">
              {insights.length === 0 ? (
                <div className="rounded-lg border border-dashed border-white/10 px-3 py-6 text-center text-[11px] leading-5 text-neutral-500">
                  {filter === "UNREAD"
                    ? "Nenhum insight não lido."
                    : "Ainda não há insights. Registre aportes, use a simulação ou conclua aulas para eu encontrar padrões."}
                </div>
              ) : (
                insights.map((insight) => (
                  <InsightCard key={insight.id} insight={insight} onRead={markRead} />
                ))
              )}
            </div>

            {(overview?.unreadInsights ?? 0) > 0 && (
              <button
                type="button"
                onClick={() => void markAllRead()}
                className="mt-3 w-full rounded-lg border border-white/[0.08] py-2 text-[10px] font-semibold text-neutral-400 transition hover:border-accent/20 hover:text-accent"
              >
                Marcar todos como lidos
              </button>
            )}
          </section>

          <section className="card p-4">
            <h2 className="text-[12px] font-bold uppercase tracking-[0.14em] text-neutral-400">
              Preferências
            </h2>
            <div className="mt-3 space-y-3">
              <label className="flex items-center justify-between gap-3 text-[11px] text-neutral-300">
                <span>
                  Insights proativos
                  <span className="mt-0.5 block text-[9px] text-neutral-500">
                    Análises sem você precisar perguntar
                  </span>
                </span>
                <input
                  type="checkbox"
                  checked={overview?.preferences.proactiveInsights ?? true}
                  onChange={(event) => void updatePreferences({ proactiveInsights: event.target.checked })}
                  className="h-4 w-4 accent-[#facc15]"
                />
              </label>
              <label className="flex items-center justify-between gap-3 text-[11px] text-neutral-300">
                <span>
                  Notificações push
                  <span className="mt-0.5 block text-[9px] text-neutral-500">
                    {overview?.preferences.pushConfigured
                      ? "Quando um insight importante surgir"
                      : "Push ainda não configurado no servidor"}
                  </span>
                </span>
                <input
                  type="checkbox"
                  checked={overview?.preferences.pushEnabled ?? true}
                  disabled={!overview?.preferences.pushConfigured}
                  onChange={(event) => void updatePreferences({ pushEnabled: event.target.checked })}
                  className="h-4 w-4 accent-[#facc15] disabled:opacity-40"
                />
              </label>
              <label className="block text-[11px] text-neutral-300">
                Frequência
                <select
                  value={overview?.preferences.frequency ?? "WEEKLY"}
                  onChange={(event) =>
                    void updatePreferences({
                      frequency: event.target.value as FinaPreferences["frequency"],
                    })
                  }
                  className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#0d0d0d] px-2.5 py-2 text-[11px] text-neutral-200 outline-none focus:border-accent/40"
                >
                  <option value="DAILY">Diária</option>
                  <option value="WEEKLY">Semanal</option>
                  <option value="OFF">Desligada</option>
                </select>
              </label>
              {savingPrefs && <p className="text-[9px] text-neutral-500">Salvando…</p>}
            </div>
          </section>

          <p className="px-1 text-[9px] leading-4 text-neutral-600">
            {overview?.disclaimer ??
              "A Fina é educacional. Não executa ordens, não garante retornos e não substitui uma recomendação profissional."}
          </p>
        </aside>
      </div>
    </main>
  );
}
