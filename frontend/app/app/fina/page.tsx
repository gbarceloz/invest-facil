"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  Copy,
  Loader2,
  PanelLeft,
  Plus,
  Send,
  Trash2,
  X,
} from "lucide-react";
import { Fina } from "@/components/onboarding/fina";
import { useAuth } from "@/lib/auth";
import { api, ApiError } from "@/lib/api";
import { cn } from "@/lib/format";
import type {
  FinaChatResponse,
  FinaConversation,
  FinaConversationDetail,
  FinaMessage,
} from "@/lib/types";

const SUGGESTIONS = [
  "Como estão meus aportes?",
  "O que você percebe na minha carteira?",
  "Qual aula faz sentido agora?",
  "Me explica CDI de um jeito simples",
];

const THINKING_PHRASES = [
  "Fina está pensando...",
  "Organizando as ideias...",
  "Olhando sua jornada...",
  "Preparando uma resposta...",
];

type ConversationGroup = {
  label: string;
  items: FinaConversation[];
};

function errorMessage(error: unknown) {
  if (error instanceof ApiError) return error.message;
  return "Não foi possível falar com a Fina agora. Tente novamente.";
}

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

function groupLabel(iso: string) {
  const date = new Date(iso);
  const days = Math.round((startOfDay(new Date()) - startOfDay(date)) / 86_400_000);
  if (days <= 0) return "Hoje";
  if (days === 1) return "Ontem";
  if (days < 7) return "Últimos 7 dias";
  return "Anteriores";
}

function formatConversationDate(iso: string) {
  const date = new Date(iso);
  if (groupLabel(iso) === "Hoje") {
    return date.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  }
  return date.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });
}

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function renderInline(text: string, keyPrefix: string) {
  const parts = text.split(
    /(\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\)|https?:\/\/[^\s)]+)/g,
  );
  return parts.map((part, index) => {
    const key = `${keyPrefix}-${index}`;
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={key} className="font-semibold text-neutral-50">
          {part.slice(2, -2)}
        </strong>
      );
    }
    const markdownLink = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (markdownLink) {
      return (
        <a
          key={key}
          href={markdownLink[2]}
          target="_blank"
          rel="noreferrer"
          className="text-accent underline decoration-accent/40 underline-offset-2 hover:decoration-accent"
        >
          {markdownLink[1]}
        </a>
      );
    }
    if (/^https?:\/\//.test(part)) {
      return (
        <a
          key={key}
          href={part}
          target="_blank"
          rel="noreferrer"
          className="break-words text-accent underline decoration-accent/40 underline-offset-2 hover:decoration-accent"
        >
          {part}
        </a>
      );
    }
    return <span key={key}>{part}</span>;
  });
}

function RichText({ text }: { text: string }) {
  return (
    <div className="space-y-1.5">
      {text.split("\n").map((line, lineIndex) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={lineIndex} className="h-1" />;
        if (/^#{1,4}\s+/.test(trimmed)) {
          return (
            <p
              key={lineIndex}
              className="pt-1 text-[14px] font-bold leading-5 text-neutral-50"
            >
              {renderInline(trimmed.replace(/^#{1,4}\s+/, ""), `h${lineIndex}`)}
            </p>
          );
        }
        if (/^[-*•]\s+/.test(trimmed)) {
          return (
            <div key={lineIndex} className="flex gap-2 pl-0.5">
              <span className="mt-0.5 shrink-0 text-accent" aria-hidden="true">
                •
              </span>
              <p className="min-w-0 flex-1">
                {renderInline(trimmed.replace(/^[-*•]\s+/, ""), `b${lineIndex}`)}
              </p>
            </div>
          );
        }
        const numbered = trimmed.match(/^(\d+)\.\s+(.*)$/);
        if (numbered) {
          return (
            <div key={lineIndex} className="flex gap-2 pl-0.5">
              <span className="min-w-[1.1rem] shrink-0 font-semibold text-accent">
                {numbered[1]}.
              </span>
              <p className="min-w-0 flex-1">
                {renderInline(numbered[2], `n${lineIndex}`)}
              </p>
            </div>
          );
        }
        return (
          <p key={lineIndex} className="whitespace-pre-wrap">
            {renderInline(line, `p${lineIndex}`)}
          </p>
        );
      })}
    </div>
  );
}

function FinaAvatar({ size = 32, pose = "book" }: { size?: number; pose?: "wave" | "coin" | "jump" | "book" | "run" }) {
  return (
    <div
      className="grid shrink-0 place-items-center rounded-full border border-accent/20 bg-[#111111] p-1"
      style={{ width: size + 8, height: size + 8 }}
    >
      <Fina pose={pose} size={size} animated={false} />
    </div>
  );
}

function poseFor(intent?: string | null): "wave" | "coin" | "jump" | "book" | "run" {
  const value = intent ?? "";
  if (value === "GREETING" || value === "HOW_ARE_YOU" || value === "RAPPORT"
    || value === "THANKS" || value === "GOODBYE" || value === "EMPATHY") {
    return "wave";
  }
  if (value === "CONTRIBUTIONS" || value === "GOALS" || value === "EVOLUTION"
    || value === "DIVERSIFICATION" || value === "INSIGHT"
    || value === "RECOMMENDATION") {
    return "coin";
  }
  return "book";
}

type SidebarProps = {
  conversations: FinaConversation[];
  grouped: ConversationGroup[];
  activeId: string | null;
  loading: boolean;
  deleteTarget: string | null;
  onNew: () => void;
  onSelect: (id: string) => void;
  onDelete: (id: string) => void;
  onDeleteTarget: (id: string | null) => void;
  onClose?: () => void;
};

function SidebarContent({
  conversations,
  grouped,
  activeId,
  loading,
  deleteTarget,
  onNew,
  onSelect,
  onDelete,
  onDeleteTarget,
  onClose,
}: SidebarProps) {
  return (
    <>
      <div className="flex items-center gap-3 px-4 pb-4 pt-5">
        <FinaAvatar size={34} pose="coin" />
        <div className="min-w-0">
          <p className="text-sm font-extrabold tracking-tight text-neutral-50">Fina</p>
          <p className="text-[10px] text-neutral-500">Invest Fácil</p>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="ml-auto grid h-8 w-8 place-items-center rounded-lg text-neutral-500 transition hover:bg-white/[0.05] hover:text-neutral-100"
            aria-label="Fechar histórico"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="px-3">
        <button
          type="button"
          onClick={onNew}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-3 py-2.5 text-[12px] font-extrabold text-ink-950 transition hover:bg-accent-400"
        >
          <Plus className="h-4 w-4" />
          Nova conversa
        </button>
      </div>

      <div className="mt-5 flex items-center justify-between px-4">
        <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-neutral-600">
          Conversas
        </p>
        {conversations.length > 0 && (
          <span className="text-[9px] text-neutral-600">{conversations.length}</span>
        )}
      </div>

      <div className="fina-scrollbar mt-2 min-h-0 flex-1 overflow-y-auto px-2 pb-4">
        {loading ? (
          <div className="space-y-2 px-2 py-3">
            {[0, 1, 2].map((item) => (
              <div key={item} className="space-y-1.5">
                <div className="h-3 w-3/4 animate-pulse rounded bg-white/[0.06]" />
                <div className="h-2 w-1/3 animate-pulse rounded bg-white/[0.04]" />
              </div>
            ))}
          </div>
        ) : conversations.length === 0 ? (
          <p className="px-3 py-6 text-center text-[11px] leading-5 text-neutral-600">
            Nenhuma conversa ainda. Comece com uma pergunta.
          </p>
        ) : (
          grouped.map((group) => (
            <div key={group.label} className="mb-4">
              <p className="px-2 pb-1 text-[9px] font-bold uppercase tracking-[0.14em] text-neutral-600">
                {group.label}
              </p>
              <div className="space-y-0.5">
                {group.items.map((conversation) => {
                  const active = conversation.id === activeId;
                  return (
                    <div
                      key={conversation.id}
                      className={cn(
                        "group flex items-center gap-1.5 rounded-lg px-2 py-2 transition",
                        active
                          ? "bg-accent/[0.09] text-neutral-50"
                          : "text-neutral-400 hover:bg-white/[0.04] hover:text-neutral-200",
                      )}
                    >
                      <button
                        type="button"
                        onClick={() => onSelect(conversation.id)}
                        className="min-w-0 flex-1 text-left"
                      >
                        <span className="block truncate text-[11.5px] font-medium">
                          {conversation.title}
                        </span>
                        <span className="mt-0.5 block text-[9px] text-neutral-600">
                          {formatConversationDate(conversation.updatedAt)}
                        </span>
                      </button>
                      {deleteTarget === conversation.id ? (
                        <span className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onDelete(conversation.id)}
                            className="rounded px-1.5 py-0.5 text-[9px] font-bold text-red-300 transition hover:bg-red-500/10"
                          >
                            Excluir
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteTarget(null)}
                            className="grid h-5 w-5 place-items-center rounded text-neutral-500 hover:text-neutral-200"
                            aria-label="Cancelar exclusão"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onDeleteTarget(conversation.id)}
                          className="grid h-6 w-6 place-items-center rounded text-neutral-600 opacity-0 transition hover:bg-white/[0.05] hover:text-red-300 group-hover:opacity-100"
                          aria-label="Excluir conversa"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </div>

      <div className="border-t border-white/[0.05] px-4 pb-5 pt-3">
        <p className="text-[9px] leading-4 text-neutral-600">
          A Fina usa apenas os seus dados da plataforma.
        </p>
      </div>
    </>
  );
}

export default function FinaPage() {
  const { user } = useAuth();
  const firstName = user?.name?.trim().split(/\s+/)[0] ?? "";
  const [conversations, setConversations] = useState<FinaConversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<FinaMessage[]>([]);
  const [input, setInput] = useState("");
  const [loadingList, setLoadingList] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [failedText, setFailedText] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [thinkingIndex, setThinkingIndex] = useState(0);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const hydrated = useRef(false);

  const scrollToBottom = useCallback((smooth = true) => {
    const element = scrollRef.current;
    if (!element) return;
    element.scrollTo({
      top: element.scrollHeight,
      behavior: smooth ? "smooth" : "auto",
    });
  }, []);

  const loadConversation = useCallback(async (id: string) => {
    setLoadingMessages(true);
    setError(null);
    try {
      const detail = await api.get<FinaConversationDetail>(
        `/api/v1/fina/conversations/${id}`,
      );
      setActiveId(id);
      setMessages(detail.messages);
      setDrawerOpen(false);
      requestAnimationFrame(() => scrollToBottom(false));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoadingMessages(false);
    }
  }, [scrollToBottom]);

  const loadConversations = useCallback(async () => {
    const list = await api.get<FinaConversation[]>("/api/v1/fina/conversations");
    setConversations(list);
    return list;
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoadingList(true);
      try {
        const list = await loadConversations();
        if (!active) return;
        if (!hydrated.current) {
          hydrated.current = true;
          if (list[0]) {
            await loadConversation(list[0].id);
          }
        }
      } catch (err) {
        if (active) setError(errorMessage(err));
      } finally {
        if (active) setLoadingList(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [loadConversation, loadConversations]);

  useEffect(() => {
    const element = textareaRef.current;
    if (!element) return;
    element.style.height = "0px";
    element.style.height = `${Math.min(element.scrollHeight, 160)}px`;
  }, [input]);

  useEffect(() => {
    if (messages.length === 0) return;
    scrollToBottom(true);
  }, [messages, sending, scrollToBottom]);

  useEffect(() => {
    if (!sending) {
      setThinkingIndex(0);
      return;
    }
    const timer = window.setInterval(() => {
      setThinkingIndex((current) => (current + 1) % THINKING_PHRASES.length);
    }, 2000);
    return () => window.clearInterval(timer);
  }, [sending]);

  const grouped = useMemo(() => {
    const groups: ConversationGroup[] = [];
    for (const conversation of conversations) {
      const label = groupLabel(conversation.updatedAt);
      let group = groups.find((item) => item.label === label);
      if (!group) {
        group = { label, items: [] };
        groups.push(group);
      }
      group.items.push(conversation);
    }
    return groups;
  }, [conversations]);

  function newConversation() {
    setActiveId(null);
    setMessages([]);
    setInput("");
    setError(null);
    setFailedText(null);
    setDrawerOpen(false);
    requestAnimationFrame(() => textareaRef.current?.focus());
  }

  async function send(raw?: string) {
    const text = (raw ?? input).trim();
    if (!text || sending) return;
    const optimisticId = `temp-${Date.now()}`;
    const optimistic: FinaMessage = {
      id: optimisticId,
      role: "USER",
      content: text,
      createdAt: new Date().toISOString(),
    };
    setMessages((current) => [...current, optimistic]);
    setInput("");
    setSending(true);
    setError(null);
    setFailedText(null);
    try {
      const response = await api.post<FinaChatResponse>("/api/v1/fina/chat", {
        message: text,
        conversationId: activeId,
      });
      setMessages((current) => [
        ...current.filter((message) => message.id !== optimisticId),
        response.userMessage,
        response.message,
      ]);
      setActiveId(response.conversationId);
      try {
        await loadConversations();
      } catch {
        // A conversa já foi salva; a lista pode ser atualizada na próxima abertura.
      }
      requestAnimationFrame(() => textareaRef.current?.focus());
    } catch (err) {
      setMessages((current) => current.filter((message) => message.id !== optimisticId));
      setFailedText(text);
      setError(errorMessage(err));
    } finally {
      setSending(false);
    }
  }

  async function removeConversation(id: string) {
    try {
      await api.delete(`/api/v1/fina/conversations/${id}`);
      const remaining = conversations.filter((conversation) => conversation.id !== id);
      setConversations(remaining);
      setDeleteTarget(null);
      if (activeId === id) {
        if (remaining[0]) {
          await loadConversation(remaining[0].id);
        } else {
          newConversation();
        }
      }
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  async function copyMessage(message: FinaMessage) {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopiedId(message.id);
      window.setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // Sem permissão de clipboard: a conversa continua normalmente.
    }
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      void send();
    }
  }

  const sidebarProps: SidebarProps = {
    conversations,
    grouped,
    activeId,
    loading: loadingList,
    deleteTarget,
    onNew: newConversation,
    onSelect: (id) => void loadConversation(id),
    onDelete: (id) => void removeConversation(id),
    onDeleteTarget: setDeleteTarget,
  };

  return (
    <div className="relative flex h-[calc(100dvh-3.5rem-4.5rem)] w-full overflow-hidden bg-[#080808] lg:h-[calc(100dvh-3.5rem)]">
      <aside className="hidden w-[300px] shrink-0 flex-col border-r border-white/[0.06] bg-[#0b0b0b] lg:flex">
        <SidebarContent {...sidebarProps} />
      </aside>

      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setDrawerOpen(false)}
            aria-label="Fechar histórico"
          />
          <aside className="relative flex h-full w-[86%] max-w-[320px] flex-col border-r border-white/10 bg-[#0b0b0b] shadow-2xl">
            <SidebarContent
              {...sidebarProps}
              onClose={() => setDrawerOpen(false)}
            />
          </aside>
        </div>
      )}

      <section className="flex min-w-0 flex-1 flex-col bg-[radial-gradient(ellipse_at_top,rgba(250,204,21,0.055),transparent_52%)]">
        <header className="flex h-16 shrink-0 items-center gap-3 border-b border-white/[0.06] bg-[#080808]/80 px-4 backdrop-blur-xl sm:px-6">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="grid h-9 w-9 place-items-center rounded-lg text-neutral-400 transition hover:bg-white/[0.05] hover:text-neutral-100 lg:hidden"
            aria-label="Abrir histórico de conversas"
          >
            <PanelLeft className="h-4 w-4" />
          </button>

          <div className="flex min-w-0 items-center gap-3">
            <div className="relative">
              <FinaAvatar size={30} pose="wave" />
              <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#080808] bg-emerald-400" />
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-[13px] font-extrabold tracking-tight text-neutral-50">
                Fina
              </h1>
            </div>
          </div>

          <div className="ml-auto flex items-center gap-1.5">
            <button
              type="button"
              onClick={newConversation}
              className="grid h-9 w-9 place-items-center rounded-lg border border-white/[0.08] bg-white/[0.03] text-neutral-300 transition hover:border-accent/25 hover:text-accent lg:hidden"
              aria-label="Nova conversa"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </header>

        <div ref={scrollRef} className="fina-scrollbar min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <div className="mx-auto flex min-h-full w-full max-w-3xl flex-col px-4 py-6 sm:px-6 sm:py-8">
            {loadingMessages ? (
              <div className="flex flex-1 items-center justify-center py-16">
                <span className="inline-flex items-center gap-2 text-[11px] text-neutral-500">
                  <Loader2 className="h-4 w-4 animate-spin text-accent" />
                  Abrindo a conversa...
                </span>
              </div>
            ) : messages.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center py-8 text-center">
                <div className="relative">
                  <span className="absolute inset-0 rounded-full bg-accent/15 blur-3xl" aria-hidden="true" />
                  <div className="relative grid h-24 w-24 place-items-center rounded-full border border-accent/20 bg-[#101010] p-3 shadow-glow">
                    <Fina pose="wave" size={80} priority />
                  </div>
                </div>
                <h2 className="mt-5 text-2xl font-extrabold tracking-tight text-neutral-50">
                  {firstName ? `Oi, ${firstName}.` : "Oi."}{" "}
                  <span className="text-neutral-400">Tudo bem?</span>
                </h2>
                <p className="mt-2 max-w-md text-[13px] leading-6 text-neutral-400">
                  Pode me perguntar sobre seus aportes, suas metas, a simulação ou
                  qualquer conceito de investimentos. Sem julgamentos e sem promessas.
                </p>
                <div className="mt-7 flex max-w-lg flex-wrap justify-center gap-2">
                  {SUGGESTIONS.map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={() => void send(suggestion)}
                      className="rounded-full border border-white/[0.08] bg-white/[0.03] px-3.5 py-2 text-left text-[11px] font-medium text-neutral-300 transition hover:border-accent/30 hover:bg-accent/[0.06] hover:text-neutral-50"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
                <p className="mt-8 text-[10px] text-neutral-600">
                  A Fina usa apenas os seus dados da plataforma.
                </p>
              </div>
            ) : (
              <div className="space-y-5">
                {messages.map((message) => {
                  const isUser = message.role === "USER";
                  return (
                    <div
                      key={message.id}
                      className={cn(
                        "group flex animate-fade-up gap-2.5",
                        isUser ? "justify-end" : "items-start justify-start",
                      )}
                    >
                      {!isUser && (
                        <FinaAvatar size={26} pose={poseFor(message.intent)} />
                      )}
                      <div className={cn("min-w-0 max-w-[86%] sm:max-w-[78%]", isUser && "flex flex-col items-end")}>
                        <div
                          className={cn(
                            "px-4 py-3 text-[13px] leading-6",
                            isUser
                              ? "rounded-2xl rounded-br-md bg-accent font-medium text-ink-950"
                              : "rounded-2xl rounded-tl-md border border-white/[0.07] bg-[#121212] text-neutral-200 shadow-[0_8px_30px_-24px_rgba(0,0,0,0.9)]",
                          )}
                        >
                          <RichText text={message.content} />
                        </div>
                        <div
                          className={cn(
                            "mt-1 flex items-center gap-2 text-[9px] text-neutral-600",
                            isUser ? "justify-end" : "justify-start",
                          )}
                        >
                          <span>{formatTime(message.createdAt)}</span>
                          {!isUser && (
                            <button
                              type="button"
                              onClick={() => void copyMessage(message)}
                              className="opacity-0 transition hover:text-neutral-300 group-hover:opacity-100"
                              aria-label="Copiar resposta da Fina"
                            >
                              {copiedId === message.id ? (
                                <Check className="h-3 w-3 text-emerald-300" />
                              ) : (
                                <Copy className="h-3 w-3" />
                              )}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {sending && (
              <div className="mt-5 flex items-start gap-2.5" role="status" aria-label="Fina digitando">
                <FinaAvatar size={26} pose="book" />
                <div className="flex items-center gap-2.5 rounded-2xl rounded-tl-md border border-white/[0.07] bg-[#121212] px-4 py-3.5">
                  <span className="flex items-center gap-1.5">
                    {[0, 1, 2].map((dot) => (
                      <span
                        key={dot}
                        className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent"
                        style={{ animationDelay: `${dot * 160}ms` }}
                      />
                    ))}
                  </span>
                  <span className="text-[11px] text-neutral-500">
                    {THINKING_PHRASES[thinkingIndex]}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="shrink-0 border-t border-white/[0.06] bg-[#080808]/95 px-4 pb-3 pt-3 backdrop-blur-xl sm:px-6">
          <div className="mx-auto w-full max-w-3xl">
            {error && (
              <div className="mb-2 flex items-center justify-between gap-3 rounded-lg border border-red-500/20 bg-red-500/[0.06] px-3 py-2 text-[11px] text-red-200">
                <span className="min-w-0">{error}</span>
                {failedText && (
                  <button
                    type="button"
                    onClick={() => {
                      setError(null);
                      void send(failedText);
                    }}
                    className="shrink-0 font-bold text-accent hover:underline"
                  >
                    Tentar de novo
                  </button>
                )}
              </div>
            )}

            <div className="relative flex items-end gap-2 rounded-2xl border border-white/10 bg-[#101010] p-2 shadow-[0_18px_50px_-28px_rgba(0,0,0,0.95)] focus-within:border-accent/35">
              <textarea
                ref={textareaRef}
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={handleKeyDown}
                rows={1}
                maxLength={2000}
                placeholder={
                  firstName
                    ? `Pergunte algo à Fina, ${firstName}…`
                    : "Pergunte sobre seus aportes, sua carteira, uma aula…"
                }
                aria-label="Mensagem para a Fina"
                className="max-h-40 min-h-[44px] flex-1 resize-none bg-transparent px-2 py-2.5 text-[13px] leading-5 text-neutral-100 outline-none placeholder:text-neutral-600"
              />
              <button
                type="button"
                onClick={() => void send()}
                disabled={sending || !input.trim()}
                className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-accent text-ink-950 transition hover:bg-accent-400 disabled:cursor-not-allowed disabled:opacity-35"
                aria-label="Enviar mensagem"
              >
                {sending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </button>
            </div>
            <p className="mt-2 text-center text-[9px] leading-4 text-neutral-600">
              A Fina é educacional. Não executa ordens, não garante retornos e não substitui
              uma recomendação profissional.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
