"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  History,
  Pause,
  Pencil,
  Play,
  Plus,
  Target,
  Trash2,
} from "lucide-react";
import { PageHeader, Stat } from "@/components/page";
import { ProgressBar } from "@/components/progress";
import { Alert, Disclaimer } from "@/components/ui";
import { api, ApiError } from "@/lib/api";
import { money } from "@/lib/format";
import type {
  FinancialGoal,
  GoalDetail,
  GoalEntryKind,
  GoalPriority,
  GoalSummary,
  GoalCategory,
} from "@/lib/types";

const CATEGORIES: { value: GoalCategory; label: string }[] = [
  { value: "EMERGENCY", label: "Reserva de emergência" },
  { value: "SAVINGS", label: "Poupança" },
  { value: "PURCHASE", label: "Compra de bens" },
  { value: "EDUCATION", label: "Estudos" },
  { value: "TRAVEL", label: "Viagem" },
  { value: "DEBT", label: "Quitação de dívidas" },
  { value: "INVESTMENT", label: "Investimentos" },
  { value: "CUSTOM", label: "Objetivo personalizado" },
];

const PRIORITIES: { value: GoalPriority; label: string }[] = [
  { value: "LOW", label: "Baixa" },
  { value: "MEDIUM", label: "Média" },
  { value: "HIGH", label: "Alta" },
];

type FormState = {
  title: string;
  category: GoalCategory;
  targetAmount: string;
  initialAmount: string;
  targetDate: string;
  priority: GoalPriority;
  notes: string;
};

const EMPTY_FORM: FormState = {
  title: "",
  category: "EMERGENCY",
  targetAmount: "",
  initialAmount: "",
  targetDate: "",
  priority: "MEDIUM",
  notes: "",
};

function categoryLabel(value: GoalCategory): string {
  return CATEGORIES.find((item) => item.value === value)?.label ?? value;
}

function dateLabel(value: string | null): string {
  if (!value) return "Sem prazo";
  return new Date(`${value}T12:00:00`).toLocaleDateString("pt-BR");
}

export default function GoalsPage() {
  const [goals, setGoals] = useState<FinancialGoal[]>([]);
  const [summary, setSummary] = useState<GoalSummary | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [entryGoalId, setEntryGoalId] = useState<string | null>(null);
  const [entryKind, setEntryKind] = useState<GoalEntryKind>("CONTRIBUTION");
  const [entryAmount, setEntryAmount] = useState("");
  const [entryNote, setEntryNote] = useState("");
  const [detail, setDetail] = useState<GoalDetail | null>(null);
  const [historyGoalId, setHistoryGoalId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [list, totals] = await Promise.all([
        api.get<FinancialGoal[]>("/api/v1/goals"),
        api.get<GoalSummary>("/api/v1/goals/summary"),
      ]);
      setGoals(list);
      setSummary(totals);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Não foi possível carregar suas metas.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const sorted = useMemo(
    () => [...goals].sort((a, b) => {
      if (a.status === "COMPLETED" && b.status !== "COMPLETED") return 1;
      if (b.status === "COMPLETED" && a.status !== "COMPLETED") return -1;
      return b.updatedAt.localeCompare(a.updatedAt);
    }),
    [goals],
  );

  function resetForm() {
    setForm(EMPTY_FORM);
    setEditingId(null);
  }

  function startEdit(goal: FinancialGoal) {
    setEditingId(goal.id);
    setForm({
      title: goal.title,
      category: goal.category,
      targetAmount: String(goal.targetAmount),
      initialAmount: String(goal.initialAmount),
      targetDate: goal.targetDate ?? "",
      priority: goal.priority,
      notes: goal.notes ?? "",
    });
    setMessage(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function submitCreate(event: React.FormEvent) {
    event.preventDefault();
    const target = Number(form.targetAmount.replace(",", "."));
    if (!form.title.trim() || !Number.isFinite(target) || target <= 0) {
      setError("Informe um nome e um valor desejado maior que zero.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const payload = {
        title: form.title.trim(),
        category: form.category,
        targetAmount: target,
        initialAmount: Number(form.initialAmount.replace(",", ".")) || 0,
        targetDate: form.targetDate || null,
        priority: form.priority,
        notes: form.notes.trim() || null,
      };
      if (editingId) {
        await api.patch<FinancialGoal>(`/api/v1/goals/${editingId}`, payload);
        setMessage("Meta atualizada.");
      } else {
        await api.post<FinancialGoal>("/api/v1/goals", payload);
        setMessage("Meta criada.");
      }
      resetForm();
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Não foi possível salvar a meta.");
    } finally {
      setSaving(false);
    }
  }

  async function addEntry(goalId: string) {
    const amount = Number(entryAmount.replace(",", "."));
    if (!Number.isFinite(amount) || amount <= 0) {
      setError("Informe um valor maior que zero.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await api.post<FinancialGoal>(`/api/v1/goals/${goalId}/entries`, {
        kind: entryKind,
        amount,
        note: entryNote.trim() || null,
      });
      setEntryAmount("");
      setEntryNote("");
      setEntryGoalId(null);
      setMessage(entryKind === "CONTRIBUTION" ? "Aporte registrado." : "Retirada registrada.");
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Não foi possível registrar a movimentação.");
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatus(goal: FinancialGoal) {
    setSaving(true);
    setError(null);
    try {
      await api.patch<FinancialGoal>(`/api/v1/goals/${goal.id}`, {
        status: goal.status === "PAUSED" ? "ACTIVE" : "PAUSED",
      });
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Não foi possível alterar o status.");
    } finally {
      setSaving(false);
    }
  }

  async function removeGoal(goal: FinancialGoal) {
    if (!window.confirm(`Excluir a meta "${goal.title}"? O histórico de aportes será removido.`)) return;
    setSaving(true);
    setError(null);
    try {
      await api.delete<void>(`/api/v1/goals/${goal.id}`);
      await load();
      setMessage("Meta excluída.");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Não foi possível excluir a meta.");
    } finally {
      setSaving(false);
    }
  }

  async function openHistory(goal: FinancialGoal) {
    if (historyGoalId === goal.id) {
      setHistoryGoalId(null);
      setDetail(null);
      return;
    }
    try {
      const data = await api.get<GoalDetail>(`/api/v1/goals/${goal.id}`);
      setDetail(data);
      setHistoryGoalId(goal.id);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Não foi possível carregar o histórico.");
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Seu plano financeiro"
        title="Metas financeiras"
        description="Planeje objetivos, registre aportes e acompanhe a evolução. Os valores são informados por você; nenhuma movimentação bancária é executada."
      />

      {error && <Alert>{error}</Alert>}
      {message && <Alert tone="success">{message}</Alert>}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Metas" value={summary?.total ?? "—"} icon={<Target className="h-4 w-4" />} />
        <Stat label="Ativas" value={summary?.active ?? "—"} hint={`${summary?.paused ?? 0} pausadas`} />
        <Stat label="Concluídas" value={summary?.completed ?? "—"} icon={<CheckCircle2 className="h-4 w-4" />} />
        <Stat
          label="Progresso agregado"
          value={`${summary?.progressPercent ?? 0}%`}
          hint={`${money(summary?.currentAmount ?? 0)} de ${money(summary?.targetAmount ?? 0)}`}
          tone="accent"
        />
      </div>

      <form onSubmit={submitCreate} className="rounded-xl border border-white/[0.07] bg-[#111111] p-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-accent">
              {editingId ? "Editar meta" : "Nova meta"}
            </p>
            <h2 className="mt-1 text-[16px] font-medium text-neutral-100">
              {editingId ? "Atualize os dados" : "Qual é o próximo objetivo?"}
            </h2>
          </div>
          {editingId && (
            <button type="button" onClick={resetForm} className="text-[11px] text-neutral-400 hover:text-neutral-100">
              Cancelar edição
            </button>
          )}
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <label className="text-[10px] text-neutral-500">
            Nome
            <input
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              maxLength={120}
              placeholder="Reserva de emergência"
              className="mt-1 w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-[12px] text-neutral-100 outline-none focus:border-accent/50"
            />
          </label>
          <label className="text-[10px] text-neutral-500">
            Categoria
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value as GoalCategory })}
              className="mt-1 w-full rounded-lg border border-white/10 bg-[#0b0b0b] px-3 py-2 text-[12px] text-neutral-100 outline-none focus:border-accent/50"
            >
              {CATEGORIES.map((item) => (
                <option key={item.value} value={item.value}>{item.label}</option>
              ))}
            </select>
          </label>
          <label className="text-[10px] text-neutral-500">
            Valor desejado (R$)
            <input
              value={form.targetAmount}
              onChange={(e) => setForm({ ...form, targetAmount: e.target.value })}
              inputMode="decimal"
              placeholder="10000,00"
              className="mt-1 w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-[12px] text-neutral-100 outline-none focus:border-accent/50"
            />
          </label>
          <label className="text-[10px] text-neutral-500">
            Valor inicial (R$)
            <input
              value={form.initialAmount}
              onChange={(e) => setForm({ ...form, initialAmount: e.target.value })}
              inputMode="decimal"
              placeholder="0,00"
              className="mt-1 w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-[12px] text-neutral-100 outline-none focus:border-accent/50"
            />
          </label>
          <label className="text-[10px] text-neutral-500">
            Prazo desejado
            <input
              type="date"
              value={form.targetDate}
              onChange={(e) => setForm({ ...form, targetDate: e.target.value })}
              className="mt-1 w-full rounded-lg border border-white/10 bg-[#0b0b0b] px-3 py-2 text-[12px] text-neutral-100 outline-none focus:border-accent/50"
            />
          </label>
          <label className="text-[10px] text-neutral-500">
            Prioridade
            <select
              value={form.priority}
              onChange={(e) => setForm({ ...form, priority: e.target.value as GoalPriority })}
              className="mt-1 w-full rounded-lg border border-white/10 bg-[#0b0b0b] px-3 py-2 text-[12px] text-neutral-100 outline-none focus:border-accent/50"
            >
              {PRIORITIES.map((item) => (
                <option key={item.value} value={item.value}>{item.label}</option>
              ))}
            </select>
          </label>
          <label className="text-[10px] text-neutral-500 sm:col-span-2 lg:col-span-3">
            Observações (opcional)
            <input
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              maxLength={500}
              placeholder="Ex.: seis meses de despesas essenciais"
              className="mt-1 w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-[12px] text-neutral-100 outline-none focus:border-accent/50"
            />
          </label>
        </div>

        <button type="submit" disabled={saving} className="btn-primary mt-4 px-4 py-2.5 text-[12px]">
          <Plus className="h-4 w-4" />
          {saving ? "Salvando..." : editingId ? "Salvar alterações" : "Criar meta"}
        </button>
      </form>

      {loading ? (
        <div className="grid gap-3 lg:grid-cols-2">
          {[0, 1].map((item) => <div key={item} className="h-52 animate-pulse rounded-xl bg-white/[0.03]" />)}
        </div>
      ) : sorted.length === 0 ? (
        <div className="rounded-xl border border-white/[0.07] bg-[#111111] p-8 text-center">
          <Target className="mx-auto h-8 w-8 text-accent" />
          <p className="mt-3 text-[15px] font-medium text-neutral-100">Nenhuma meta criada.</p>
          <p className="mt-1 text-[11px] text-neutral-500">Comece com uma reserva de emergência ou um objetivo pessoal.</p>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {sorted.map((goal) => (
            <article key={goal.id} className="rounded-xl border border-white/[0.07] bg-[#111111] p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-accent">
                    {categoryLabel(goal.category)} · {goal.priority}
                  </p>
                  <h2 className="mt-1 text-[18px] font-medium text-neutral-100">{goal.title}</h2>
                  <p className="mt-1 text-[10px] text-neutral-500">
                    {goal.status === "COMPLETED" ? "Concluída" : goal.status === "PAUSED" ? "Pausada" : "Ativa"}
                    {" · "}prazo {dateLabel(goal.targetDate)}
                  </p>
                </div>
                <div className="flex gap-1">
                  <button type="button" aria-label="Editar meta" onClick={() => startEdit(goal)} className="rounded-lg border border-white/10 p-2 text-neutral-400 hover:text-neutral-100">
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button type="button" aria-label="Excluir meta" onClick={() => void removeGoal(goal)} className="rounded-lg border border-white/10 p-2 text-neutral-400 hover:text-red-300">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="mt-4 flex items-end justify-between gap-3">
                <div>
                  <p className="text-[22px] font-medium text-neutral-100">{money(goal.currentAmount)}</p>
                  <p className="text-[10px] text-neutral-500">de {money(goal.targetAmount)}</p>
                </div>
                <p className="text-[11px] font-semibold text-accent">{goal.progressPercent}%</p>
              </div>
              <ProgressBar value={goal.progressPercent} className="mt-3" />
              <p className="mt-2 text-[10px] text-neutral-500">
                {goal.status === "COMPLETED"
                  ? "Objetivo atingido com os valores registrados."
                  : `Faltam ${money(goal.remainingAmount)}.`}
              </p>
              {goal.projectedCompletionDate && goal.status !== "COMPLETED" && (
                <p className="mt-1 flex items-center gap-1 text-[10px] text-neutral-500">
                  <CalendarDays className="h-3 w-3" /> Projeção: {dateLabel(goal.projectedCompletionDate)} — {goal.projectionBasis}
                </p>
              )}

              <div className="mt-4 flex flex-wrap gap-2">
                <button type="button" onClick={() => { setEntryGoalId(goal.id); setEntryKind("CONTRIBUTION"); }} className="btn-secondary px-3 py-1.5 text-[11px]">
                  <ArrowUpRight className="h-3.5 w-3.5" /> Aportar
                </button>
                <button type="button" onClick={() => { setEntryGoalId(goal.id); setEntryKind("WITHDRAWAL"); }} className="btn-secondary px-3 py-1.5 text-[11px]">
                  <ArrowDownRight className="h-3.5 w-3.5" /> Retirar
                </button>
                <button type="button" onClick={() => void toggleStatus(goal)} className="btn-secondary px-3 py-1.5 text-[11px]">
                  {goal.status === "PAUSED" ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                  {goal.status === "PAUSED" ? "Retomar" : "Pausar"}
                </button>
                <button type="button" onClick={() => void openHistory(goal)} className="btn-secondary px-3 py-1.5 text-[11px]">
                  <History className="h-3.5 w-3.5" /> Histórico
                </button>
              </div>

              {entryGoalId === goal.id && (
                <div className="mt-3 rounded-lg border border-accent/20 bg-accent/[0.03] p-3">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-accent">
                    {entryKind === "CONTRIBUTION" ? "Registrar aporte" : "Registrar retirada"}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <input
                      value={entryAmount}
                      onChange={(e) => setEntryAmount(e.target.value)}
                      inputMode="decimal"
                      placeholder="Valor (R$)"
                      className="w-28 rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-[12px] text-neutral-100 outline-none"
                    />
                    <input
                      value={entryNote}
                      onChange={(e) => setEntryNote(e.target.value)}
                      placeholder="Observação (opcional)"
                      className="min-w-40 flex-1 rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-[12px] text-neutral-100 outline-none"
                    />
                    <button type="button" disabled={saving} onClick={() => void addEntry(goal.id)} className="btn-primary px-3 py-2 text-[11px]">
                      Registrar
                    </button>
                    <button type="button" onClick={() => setEntryGoalId(null)} className="text-[11px] text-neutral-500">
                      Cancelar
                    </button>
                  </div>
                </div>
              )}

              {historyGoalId === goal.id && detail?.goal.id === goal.id && (
                <div className="mt-3 space-y-2 border-t border-white/[0.07] pt-3">
                  {detail.entries.length === 0 ? (
                    <p className="text-[10px] text-neutral-500">Nenhuma movimentação registrada.</p>
                  ) : detail.entries.map((entry) => (
                    <div key={entry.id} className="flex items-center justify-between text-[11px]">
                      <span className="text-neutral-400">
                        {entry.kind === "CONTRIBUTION" ? "Aporte" : "Retirada"} · {new Date(entry.occurredAt).toLocaleDateString("pt-BR")}
                        {entry.note ? ` · ${entry.note}` : ""}
                      </span>
                      <span className={entry.kind === "CONTRIBUTION" ? "text-emerald-300" : "text-red-300"}>
                        {entry.kind === "CONTRIBUTION" ? "+" : "−"}{money(entry.amount)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      <Disclaimer text="Metas e aportes são registros manuais para educação financeira. Não há movimentação bancária, investimento real ou garantia de retorno. Projeções usam apenas a média dos valores já informados." />
    </div>
  );
}
