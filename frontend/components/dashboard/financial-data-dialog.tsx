"use client";

import { useEffect, useState } from "react";
import { Loader2, X } from "lucide-react";
import { CurrencyField } from "@/components/onboarding/currency-field";
import { Alert } from "@/components/ui";
import { ApiError } from "@/lib/api";

export function FinancialDataDialog({
  open,
  initialSavings,
  initialExpenses,
  onSave,
  onClose,
}: {
  open: boolean;
  initialSavings: number | null;
  initialExpenses: number | null;
  onSave: (savingsCapacityCents: number | null, essentialExpensesCents: number | null) => Promise<void>;
  onClose: () => void;
}) {
  const [savings, setSavings] = useState<number | null>(initialSavings);
  const [expenses, setExpenses] = useState<number | null>(initialExpenses);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setSavings(initialSavings);
    setExpenses(initialExpenses);
    setError(null);
  }, [open, initialSavings, initialExpenses]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !saving) onClose();
    };
    window.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [open, onClose, saving]);

  if (!open) return null;

  async function handleSave() {
    setSaving(true);
    setError(null);
    try {
      await onSave(savings, expenses);
      onClose();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Não foi possível salvar seus dados. Tente novamente.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="onb-fade fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-3 backdrop-blur-sm sm:items-center sm:p-5"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="financial-dialog-title"
        className="onb-enter max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-2xl border border-white/[0.1] bg-[#111111] p-5 shadow-[0_30px_80px_-30px_rgba(0,0,0,0.9)] sm:p-6"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-accent">
              Ajuste rápido
            </p>
            <h2
              id="financial-dialog-title"
              className="mt-1 text-[19px] font-medium tracking-[-0.03em] text-neutral-100"
            >
              Editar dados financeiros
            </h2>
            <p className="mt-1 text-[11px] leading-5 text-neutral-500">
              Atualize só o que falta. O resto do seu perfil continua igual.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Fechar edição de dados financeiros"
            className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-neutral-500 transition hover:bg-white/[0.06] hover:text-neutral-200 disabled:opacity-50"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-5 space-y-4">
          <CurrencyField
            id="edit-savings"
            label="Quanto sobra para guardar"
            value={savings}
            onChange={setSavings}
            autoFocus
          />
          <CurrencyField
            id="edit-expenses"
            label="Despesas essenciais por mês"
            value={expenses}
            onChange={setExpenses}
            hint="Moradia, alimentação, transporte, saúde e contas básicas."
          />
        </div>

        {error && <Alert className="mt-4">{error}</Alert>}

        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row">
          <button type="button" onClick={onClose} disabled={saving} className="btn-secondary flex-1">
            Cancelar
          </button>
          <button
            type="button"
            onClick={() => void handleSave()}
            disabled={saving}
            className="btn-primary flex-1"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
            Salvar e atualizar
          </button>
        </div>

        <p className="mt-3 text-[10px] leading-4 text-neutral-600">
          A economia mensal usa a sobra informada. A meta de reserva é calculada como 6× as
          despesas essenciais.
        </p>
      </div>
    </div>
  );
}
