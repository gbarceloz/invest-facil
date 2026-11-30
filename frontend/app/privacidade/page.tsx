import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ShieldCheck } from "lucide-react";
import { Logo } from "@/components/logo";
import { SiteHeader } from "@/components/site-header";
import { Disclaimer } from "@/components/ui";

export const metadata: Metadata = {
  title: "Política de Privacidade",
  description:
    "Política de Privacidade da Invest Fácil: dados coletados, finalidades, bases legais, retenção, exclusão de conta e direitos LGPD.",
  openGraph: {
    title: "Política de Privacidade · Invest Fácil",
    description: "Como a Invest Fácil trata dados pessoais e protege sua privacidade.",
    type: "article",
    locale: "pt_BR",
  },
};

const CONTACT_EMAIL = "investfacilexperients@gmail.com";

const SECTIONS: { title: string; body: string[] }[] = [
  {
    title: "Quem somos e contato",
    body: [
      "A Invest Fácil é uma plataforma de educação financeira. O controlador dos dados pessoais tratados nesta política é a Invest Fácil, contatável pelo e-mail abaixo.",
      `Contato do encarregado/privacidade: ${CONTACT_EMAIL}.`,
    ],
  },
  {
    title: "Dados que coletamos",
    body: [
      "Dados de conta: nome, e-mail, senha protegida por hash, foto de perfil opcional, preferências de idioma/fuso e estado de verificação de e-mail.",
      "Dados de aprendizagem: aulas iniciadas e concluídas, vídeos assistidos, respostas de quiz, acertos e erros por conceito, tentativas, atividades práticas concluídas, XP, nível, conquistas, sequência de estudos e fichas.",
      "Dados financeiros informados voluntariamente: objetivos, faixa de renda, capacidade de poupança, despesas essenciais, reserva de emergência, dívidas, gatilhos de consumo e cenários salvos no simulador.",
      "Dados técnicos e de segurança: endereço IP, user agent, datas de acesso, eventos de autenticação, identificadores de dispositivo e token de push. Não registramos senhas, tokens de acesso ou dados bancários em logs.",
    ],
  },
  {
    title: "Finalidades e bases legais",
    body: [
      "Execução do contrato e funcionamento da conta: autenticar, salvar progresso, personalizar a experiência, emitir XP/conquistas e sincronizar site e aplicativo.",
      "Legítimo interesse e segurança: prevenir fraude, abuso, reutilização de sessão, ataques e incidentes; manter auditoria de autenticação.",
      "Consentimento: comunicações opcionais de push, quando você habilita conquistas, nível ou lembretes nas preferências.",
      "Cumprimento de obrigação legal ou regulatória: retenção de registros exigidos pela legislação aplicável.",
    ],
  },
  {
    title: "Compartilhamento",
    body: [
      "Usamos provedores de infraestrutura para operar a plataforma, como Supabase (banco/armazenamento), Render (backend), Vercel (website) e Google/Firebase (login e notificações). Esses provedores tratam dados apenas conforme nossas instruções e suas políticas.",
      "Não vendemos dados pessoais. Não usamos seus dados financeiros para publicidade. Não há integração bancária, Open Finance ou execução de investimentos.",
    ],
  },
  {
    title: "Retenção e exclusão",
    body: [
      "Mantemos os dados enquanto a conta estiver ativa e pelo prazo necessário às finalidades acima, inclusive obrigações legais, prevenção a fraude e exercício regular de direitos.",
      "Você pode excluir a conta no aplicativo em Perfil → Excluir minha conta ou pelo website em /excluir-conta. A exclusão anonimiza nome, e-mail, senha, foto, MFA e dados financeiros; revoga sessões, tokens e dispositivos de push. O histórico de aprendizagem pode permanecer pseudonimizado para preservar a integridade do progresso e métricas agregadas.",
      "Registros de segurança podem ser retidos pelo prazo legal aplicável, sem uso para outras finalidades.",
    ],
  },
  {
    title: "Seus direitos (LGPD)",
    body: [
      "Você pode solicitar confirmação de tratamento, acesso, correção, anonimização, bloqueio, eliminação, portabilidade quando aplicável, informação sobre compartilhamento e revogação de consentimento.",
      "Use Perfil → Excluir minha conta para eliminação, ou envie sua solicitação para o e-mail de contato. Responderemos nos prazos legais e poderemos confirmar sua identidade para proteger a conta.",
    ],
  },
  {
    title: "Analytics educacional",
    body: [
      "Registramos eventos de aprendizagem com identificador pseudônimo da conta para entender funil, conclusão de aulas, quizzes, atividades práticas e retorno. Não registramos senhas, respostas financeiras detalhadas, conteúdo de reflexões ou dados bancários nesses eventos.",
      "As métricas são usadas para melhorar o produto e são exibidas de forma agregada no painel administrativo. Não usamos ferramentas pagas de analytics, publicidade comportamental ou venda de dados. O acesso aos eventos é restrito por autenticação e autorização administrativa.",
    ],
  },
  {
    title: "Segurança",
    body: [
      "Adotamos senha com hash, tokens de sessão com rotação, MFA opcional, controle de acesso por usuário (RLS), rate limiting, validação de entrada e separação de credenciais privilegiadas no backend.",
      "Nenhum sistema é totalmente imune a incidentes. Em caso de incidente relevante, adotaremos as medidas de contenção e comunicação previstas na LGPD.",
    ],
  },
  {
    title: "Cookies e tecnologias similares",
    body: [
      "O website usa cookies estritamente necessários para autenticação e segurança. O aplicativo usa armazenamento seguro do sistema para o refresh token. Não usamos cookies de publicidade comportamental.",
    ],
  },
  {
    title: "Menores de idade",
    body: [
      "A plataforma é educacional e não é direcionada a menores de 18 anos sem supervisão dos responsáveis. Se identificarmos conta de menor sem base legal adequada, poderemos restringir ou eliminar os dados.",
    ],
  },
  {
    title: "Alterações e contato",
    body: [
      "Podemos atualizar esta política para refletir mudanças no produto ou na lei. A data de atualização será exibida no topo. Alterações relevantes serão comunicadas pelos canais da plataforma.",
      `Dúvidas, solicitações LGPD e incidentes: ${CONTACT_EMAIL}.`,
    ],
  },
];

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-[#090909] text-neutral-100">
      <SiteHeader />
      <main className="mx-auto max-w-3xl px-5 pb-16 pt-28 sm:px-8">
        <div className="flex items-center justify-between gap-4">
          <Link href="/" aria-label="Invest Fácil — início">
            <Logo />
          </Link>
          <Link href="/termos" className="text-[11px] text-neutral-400 hover:text-neutral-100">
            Termos de Uso
          </Link>
        </div>

        <header className="mt-8">
          <span className="inline-flex items-center gap-1.5 rounded-md border border-accent/25 bg-accent/[0.06] px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.16em] text-accent">
            <ShieldCheck className="h-3 w-3" aria-hidden="true" />
            Documento legal
          </span>
          <h1 className="mt-4 text-[38px] font-medium leading-[1.06] tracking-[-0.045em] text-neutral-100 sm:text-[48px]">
            Política de Privacidade
          </h1>
          <p className="mt-3 text-[11px] font-medium text-neutral-500">
            Última atualização:{" "}
            <time dateTime="2026-11-30" className="text-neutral-400">
              30 de novembro de 2026
            </time>
          </p>
        </header>

        <p className="mt-6 text-[13.5px] leading-7 text-neutral-400">
          Esta política explica quais dados a Invest Fácil trata, por quê, com quem compartilha,
          por quanto tempo mantém e como você pode exercer seus direitos previstos na LGPD.
        </p>

        <article className="mt-10 overflow-hidden rounded-2xl border border-white/10 bg-[#0d0d0d]/80">
          <div className="divide-y divide-white/[0.07]">
            {SECTIONS.map((section, index) => (
              <section key={section.title} className="px-5 py-6 sm:px-8 sm:py-8">
                <div className="flex items-baseline gap-3">
                  <span className="shrink-0 text-[11px] font-semibold tabular-nums text-accent/70">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <h2 className="text-[16px] font-semibold tracking-[-0.02em] text-neutral-100 sm:text-[17px]">
                    {section.title}
                  </h2>
                </div>
                <div className="mt-3 space-y-3 text-sm leading-7 text-neutral-400 sm:pl-8">
                  {section.body.map((paragraph) => (
                    <p key={paragraph}>{paragraph}</p>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </article>

        <div className="mt-6 flex flex-col items-start justify-between gap-4 rounded-2xl border border-white/10 bg-[#0d0d0d] p-5 sm:flex-row sm:items-center sm:p-6">
          <div>
            <p className="text-[13px] font-semibold text-neutral-100">
              Excluir sua conta e seus dados
            </p>
            <p className="mt-1 text-[12px] leading-5 text-neutral-400">
              A exclusão é gratuita e pode ser feita no aplicativo ou nesta página,
              com confirmação por senha.
            </p>
          </div>
          <Link href="/excluir-conta" className="btn-secondary shrink-0 text-[11px]">
            Ir para exclusão de conta <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <Disclaimer className="mt-8" />
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link href="/" className="btn-secondary px-5 py-3 text-[13px]">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Voltar para o início
          </Link>
          <Link href="/entrar" className="btn-primary px-5 py-3 text-[13px]">
            Acessar minha conta
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </main>
    </div>
  );
}
