"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Loader2,
  Mail,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import { Logo } from "@/components/logo";
import { SiteHeader } from "@/components/site-header";
import { Alert, Disclaimer } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { api, ApiError, setAccessToken } from "@/lib/api";
import { clearDraft } from "@/lib/onboarding";

const CONTACT_EMAIL = "investfacilexperients@gmail.com";
const CONFIRMATION = "EXCLUIR";

export default function DeleteAccountPage() {
  const { user, loading, setUser } = useAuth();
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const canSubmit =
    Boolean(user) &&
    confirmation.trim().toUpperCase() === CONFIRMATION &&
    !busy;

  async function submit() {
    if (!canSubmit) return;
    setBusy(true);
    setError(null);
    try {
      await api.deleteWithBody("/api/v1/users/me", {
        password,
        confirmation: CONFIRMATION,
      });
      clearDraft();
      setAccessToken(null);
      setUser(null);
      setDone(true);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Não foi possível excluir a conta. Tente novamente.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#090909] text-neutral-100">
      <SiteHeader />
      <main className="mx-auto max-w-3xl px-5 pb-20 pt-28 sm:px-8">
        <div className="flex items-center justify-between gap-4">
          <Link href="/" aria-label="Invest Fácil — início">
            <Logo />
          </Link>
          <Link href="/privacidade" className="text-[11px] text-neutral-400 hover:text-neutral-100">
            Política de Privacidade
          </Link>
        </div>

        <header className="mt-8">
          <span className="inline-flex items-center gap-1.5 rounded-md border border-red-500/25 bg-red-500/[0.06] px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.16em] text-red-300">
            <ShieldAlert className="h-3 w-3" aria-hidden="true" />
            Conta e privacidade
          </span>
          <h1 className="mt-4 text-[38px] font-medium leading-[1.06] tracking-[-0.045em] text-neutral-100 sm:text-[48px]">
            Excluir minha conta
          </h1>
          <p className="mt-3 max-w-2xl text-[13px] leading-6 text-neutral-400">
            Esta página inicia a mesma exclusão disponível no aplicativo. A ação é
            permanente. Contas por e-mail confirmam com a senha; contas criadas pelo
            Google confirmam pela sessão autenticada.
          </p>
        </header>

        {done ? (
          <section className="mt-10 rounded-2xl border border-emerald-500/25 bg-emerald-500/[0.06] p-6 sm:p-8" role="status">
            <CheckCircle2 className="h-8 w-8 text-emerald-400" aria-hidden="true" />
            <h2 className="mt-4 text-[20px] font-semibold text-neutral-100">
              Solicitação concluída
            </h2>
            <p className="mt-2 text-[13px] leading-6 text-neutral-300">
              Sua conta foi excluída e a sessão neste navegador foi encerrada. O
              nome, e-mail, senha, foto, MFA e dados financeiros foram anonimizados.
              Registros de segurança podem ser retidos pelo prazo legal aplicável,
              sem uso para outras finalidades.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/" className="btn-primary text-[11px]">
                Voltar ao início <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <a href={`mailto:${CONTACT_EMAIL}`} className="btn-secondary text-[11px]">
                <Mail className="h-3.5 w-3.5" /> Falar com privacidade
              </a>
            </div>
          </section>
        ) : loading ? (
          <div className="mt-10 flex items-center gap-2 text-[12px] text-neutral-400" role="status">
            <Loader2 className="h-4 w-4 animate-spin text-accent" /> Verificando sessão.
          </div>
        ) : !user ? (
          <section className="mt-10 space-y-5">
            <div className="rounded-2xl border border-white/10 bg-[#0d0d0d] p-6 sm:p-8">
              <h2 className="text-[18px] font-semibold text-neutral-100">
                Entre para confirmar a exclusão
              </h2>
              <p className="mt-2 text-[12.5px] leading-6 text-neutral-400">
                Por segurança, não excluímos uma conta apenas pelo e-mail informado
                nesta página. Entre com a conta que deseja excluir; você voltará
                para cá automaticamente.
              </p>
              <Link
                href="/entrar?next=%2Fexcluir-conta"
                className="btn-primary mt-5 text-[11px]"
              >
                Entrar e continuar <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#0d0d0d] p-6 sm:p-8">
              <h2 className="text-[15px] font-semibold text-neutral-100">
                Não consegue entrar?
              </h2>
              <p className="mt-2 text-[12.5px] leading-6 text-neutral-400">
                Se você perdeu o acesso ao e-mail ou à senha, envie uma solicitação
                para o encarregado de privacidade. Não envie senha, token ou código
                MFA por e-mail; a identidade será confirmada por um canal seguro.
              </p>
              <a
                href={`mailto:${CONTACT_EMAIL}?subject=Exclus%C3%A3o%20de%20conta%20-%20Invest%20F%C3%A1cil`}
                className="btn-secondary mt-4 text-[11px]"
              >
                <Mail className="h-3.5 w-3.5" /> {CONTACT_EMAIL}
              </a>
            </div>
          </section>
        ) : (
          <section className="mt-10 space-y-5">
            <div className="rounded-2xl border border-white/10 bg-[#0d0d0d] p-6 sm:p-8">
              <div className="flex items-center gap-2 text-red-300">
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em]">
                  Ação permanente
                </p>
              </div>
              <h2 className="mt-3 text-[20px] font-semibold text-neutral-100">
                Excluir a conta de {user.email}
              </h2>
              <p className="mt-2 text-[12.5px] leading-6 text-neutral-400">
                A conta, o progresso, as metas, as carteiras fictícias e o avatar
                serão anonimizados ou removidos. O acesso será revogado em todos os
                dispositivos. Esta ação não pode ser desfeita.
              </p>

              <form
                className="mt-6 space-y-4"
                onSubmit={(event) => {
                  event.preventDefault();
                  void submit();
                }}
              >
                <label className="block text-[10px] font-medium text-neutral-400">
                  Senha atual
                  <input
                    type="password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    autoComplete="current-password"
                    placeholder="Obrigatória para contas por e-mail"
                    className="mt-1.5 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2.5 text-[13px] text-neutral-100 outline-none focus:border-accent/50"
                  />
                </label>
                <p className="-mt-2 text-[10px] leading-4 text-neutral-500">
                  Contas criadas pelo Google podem deixar em branco. O servidor valida a
                  senha quando ela existe.
                </p>
                <label className="block text-[10px] font-medium text-neutral-400">
                  Digite <strong className="text-red-300">EXCLUIR</strong> para confirmar
                  <input
                    value={confirmation}
                    onChange={(event) => setConfirmation(event.target.value)}
                    autoComplete="off"
                    autoCapitalize="characters"
                    className="mt-1.5 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2.5 text-[13px] uppercase text-neutral-100 outline-none focus:border-red-400/60"
                    required
                  />
                </label>

                {error && <Alert>{error}</Alert>}

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="submit"
                    disabled={!canSubmit}
                    className="btn border border-red-500/30 bg-red-500/10 text-[11px] text-red-200 hover:bg-red-500/15 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {busy ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Trash2 className="h-3.5 w-3.5" />
                    )}
                    {busy ? "Excluindo..." : "Excluir minha conta"}
                  </button>
                  <Link href="/app" className="btn-secondary text-[11px]">
                    <ArrowLeft className="h-3.5 w-3.5" /> Cancelar
                  </Link>
                </div>
              </form>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#0d0d0d] p-6 text-[12px] leading-6 text-neutral-400">
              <h3 className="font-semibold text-neutral-200">O que acontece depois</h3>
              <ul className="mt-2 list-disc space-y-1 pl-5">
                <li>sessões, refresh tokens e dispositivos de push são revogados;</li>
                <li>nome, e-mail, senha, foto, MFA e dados financeiros são anonimizados;</li>
                <li>o login antigo deixa de funcionar imediatamente;</li>
                <li>registros de segurança podem ser retidos pelo prazo legal aplicável.</li>
              </ul>
              <p className="mt-3">
                Dúvidas ou solicitações LGPD:{" "}
                <a className="text-accent underline decoration-accent/40" href={`mailto:${CONTACT_EMAIL}`}>
                  {CONTACT_EMAIL}
                </a>
                .
              </p>
            </div>
          </section>
        )}

        <div className="mt-8">
          <Disclaimer text="A Invest Fácil não executa ordens reais, não custodia valores e não oferece aconselhamento financeiro individual. A exclusão da conta é gratuita." />
        </div>
      </main>
    </div>
  );
}
