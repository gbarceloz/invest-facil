import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Scale,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { Logo } from "@/components/logo";
import { SiteHeader } from "@/components/site-header";
import { Disclaimer } from "@/components/ui";

export const metadata: Metadata = {
  title: "Termos de Uso",
  description:
    "Condições de uso da Invest Fácil: plataforma de educação financeira, simulações com dinheiro fictício e nenhuma recomendação de investimento.",
  openGraph: {
    title: "Termos de Uso · Invest Fácil",
    description:
      "Entenda as condições de uso da plataforma educativa Invest Fácil.",
    type: "article",
    locale: "pt_BR",
  },
};

const SECTIONS: { title: string; body: React.ReactNode }[] = [
  {
    title: "O que é a Invest Fácil",
    body: (
      <>
        <p>
          A <strong>Invest Fácil</strong> é uma plataforma de educação financeira. Nosso objetivo é
          ajudar você a entender conceitos de investimentos, organização financeira e mercado por
          meio de aulas, quizzes e simulações.
        </p>
        <p>
          Todo o conteúdo tem caráter educativo. As simulações usam <strong>dinheiro fictício</strong>.
          A Invest Fácil não é uma corretora, não executa ordens de compra ou venda, não faz
          recomendação de investimento e não garante rentabilidade.
        </p>
      </>
    ),
  },
  {
    title: "Elegibilidade e conta",
    body: (
      <>
        <p>
          Para usar a plataforma, você deve ter capacidade legal para aceitar estes Termos e
          fornecer informações verdadeiras, completas e atualizadas no cadastro.
        </p>
        <p>
          Sua conta é pessoal e intransferível. Você é responsável por manter a senha em sigilo e
          por todas as atividades realizadas com o seu acesso. Se identificar qualquer uso não
          autorizado, avise-nos pelo canal de contato ao final desta página.
        </p>
      </>
    ),
  },
  {
    title: "Uso aceitável",
    body: (
      <>
        <p>Ao usar a plataforma, você concorda em não:</p>
        <ul className="space-y-2 pt-1">
          {[
            "Tentar burlar limites, travas ou mecanismos de segurança.",
            "Extrair dados em massa, de forma automatizada, sem autorização.",
            "Interferir na segurança, na disponibilidade ou na integridade do serviço.",
            "Usar a plataforma para fins ilícitos, fraudulentos ou que violem direitos de terceiros.",
          ].map((item) => (
            <li key={item} className="flex gap-2.5">
              <span
                aria-hidden="true"
                className="mt-[11px] h-1 w-1 shrink-0 rounded-full bg-accent/80"
              />
              <span>{item}</span>
            </li>
          ))}
        </ul>
        <p>
          Podemos adotar medidas técnicas e administrativas para proteger a plataforma e seus
          usuários.
        </p>
      </>
    ),
  },
  {
    title: "Conteúdo e simuladores",
    body: (
      <>
        <p>
          Aulas, textos, quizzes, índices e simulações têm finalidade educativa. Os dados de
          mercado podem ser aproximados ou estar atrasados, e os resultados apresentados nos
          simuladores são <strong>hipotéticos</strong>: não representam desempenho real, passado ou
          futuro, nem garantia de retorno.
        </p>
        <p>
          Simulações não consideram necessariamente todos os custos, impostos ou condições de uma
          operação real. Use os resultados como ferramenta de aprendizado, não como previsão.
        </p>
      </>
    ),
  },
  {
    title: "Propriedade intelectual",
    body: (
      <>
        <p>
          A marca Invest Fácil, os textos, a identidade visual, a interface e os demais elementos da
          plataforma pertencem à Invest Fácil ou aos seus licenciantes.
        </p>
        <p>
          Você pode acessar o conteúdo para estudo pessoal e não comercial. Não é permitido copiar,
          reproduzir, distribuir, modificar, vender ou explorar comercialmente esses elementos sem
          autorização prévia por escrito, ressalvados os usos permitidos por lei.
        </p>
      </>
    ),
  },
  {
    title: "Privacidade e dados pessoais",
    body: (
      <>
        <p>
          Tratamos os dados pessoais que você fornece, como nome e e-mail, e as informações de uso
          necessárias para criar e operar sua conta, personalizar sua experiência e manter a
          segurança da plataforma.
        </p>
        <p>
          Você pode solicitar informações sobre o tratamento dos seus dados pelo canal de contato
          indicado ao final desta página. Também é possível pedir a correção ou a exclusão dos seus
          dados pessoais, observadas as obrigações legais aplicáveis.
        </p>
      </>
    ),
  },
  {
    title: "Suspensão e encerramento",
    body: (
      <>
        <p>
          Podemos suspender ou encerrar o acesso, total ou parcialmente, em caso de violação destes
          Termos, uso que represente risco à segurança da plataforma ou de outros usuários, ou por
          exigência legal. Quando possível, informaremos o motivo.
        </p>
        <p>
          Você também pode deixar de usar a plataforma a qualquer momento e solicitar o encerramento
          da conta pelo canal de contato.
        </p>
      </>
    ),
  },
  {
    title: "Limitação de responsabilidade",
    body: (
      <>
        <p>
          As decisões de investimento são exclusivamente suas. A Invest Fácil não presta
          aconselhamento financeiro individual, não indica ativos específicos e não responde por
          perdas ou resultados decorrentes de decisões tomadas fora da plataforma ou com base no
          conteúdo educativo.
        </p>
        <p>
          A plataforma é fornecida no estado em que se encontra. Trabalhamos para manter o conteúdo
          correto e o serviço disponível, mas não garantimos operação ininterrupta ou ausência de
          erros.
        </p>
      </>
    ),
  },
  {
    title: "Alterações destes Termos",
    body: (
      <>
        <p>
          Podemos atualizar estes Termos para refletir mudanças na plataforma, na legislação ou nas
          nossas práticas. A versão vigente estará sempre nesta página, com a data de atualização.
        </p>
        <p>
          Se a mudança for relevante, podemos comunicar por aviso na plataforma ou por e-mail. O uso
          continuado após a atualização indica concordância com a nova versão.
        </p>
      </>
    ),
  },
  {
    title: "Contato",
    body: (
      <>
        <p>
          Se você tiver dúvidas sobre estes Termos ou sobre o tratamento dos seus dados, fale com a
          gente pelo e-mail{" "}
          <a
            href="mailto:contato@investfacil.com.br"
            className="font-medium text-accent underline decoration-accent/40 underline-offset-4 transition hover:decoration-accent"
          >
            contato@investfacil.com.br
          </a>
          .
        </p>
      </>
    ),
  },
];

const HIGHLIGHTS = [
  {
    icon: BookOpen,
    title: "Educação, não recomendação",
    description: "Conteúdo para aprender, sem indicação de ativos.",
  },
  {
    icon: Wallet,
    title: "Dinheiro fictício",
    description: "As simulações não movimentam dinheiro real.",
  },
  {
    icon: ShieldCheck,
    title: "Você no controle",
    description: "Nenhuma ordem é executada pela plataforma.",
  },
];

export default function TermosPage() {
  return (
    <div className="min-h-screen bg-[#090909]">
      <SiteHeader />

      <main className="relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[28rem] bg-[radial-gradient(42rem_24rem_at_50%_-10%,rgba(250,204,21,0.08),transparent_70%)]"
        />
        <div className="container-page relative pb-16 pt-8 sm:pt-12">
          <div className="mx-auto w-full max-w-3xl">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-[11px] font-medium text-neutral-500 transition hover:text-neutral-200"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Voltar para o início
            </Link>

            <header className="mt-8">
              <span className="inline-flex items-center gap-1.5 rounded-md border border-accent/25 bg-accent/[0.06] px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.16em] text-accent">
                <Scale className="h-3 w-3" aria-hidden="true" />
                Documento legal
              </span>
              <h1
                id="termos-title"
                className="mt-4 text-[38px] font-medium leading-[1.06] tracking-[-0.045em] text-neutral-100 sm:text-[48px]"
              >
                Termos de Uso
              </h1>
              <p className="mt-3 text-[11px] font-medium text-neutral-500">
                Última atualização:{" "}
                <time dateTime="2026-11-28" className="text-neutral-400">
                  28 de novembro de 2026
                </time>
              </p>
              <p className="mt-5 max-w-2xl text-[13.5px] leading-7 text-neutral-400">
                Estas condições explicam o que a Invest Fácil é — e o que não é —, como usar a
                plataforma com segurança e quais são as responsabilidades de cada lado. Em resumo:
                educação financeira, simulações com dinheiro fictício e nenhuma promessa de
                rentabilidade.
              </p>
            </header>

            <div className="mt-8 grid gap-px overflow-hidden rounded-2xl border border-white/10 bg-white/[0.07] sm:grid-cols-3">
              {HIGHLIGHTS.map(({ icon: Icon, title, description }) => (
                <div key={title} className="bg-[#0d0d0d] p-4 sm:p-5">
                  <Icon className="h-4 w-4 text-accent/80" aria-hidden="true" />
                  <p className="mt-2.5 text-[12px] font-semibold text-neutral-200">{title}</p>
                  <p className="mt-1 text-[11px] leading-5 text-neutral-500">{description}</p>
                </div>
              ))}
            </div>

            <article
              aria-labelledby="termos-title"
              className="mt-10 overflow-hidden rounded-2xl border border-white/10 bg-[#0d0d0d]/80"
            >
              <div className="divide-y divide-white/[0.07]">
                {SECTIONS.map((section, index) => (
                  <section key={section.title} className="px-5 py-6 sm:px-8 sm:py-8">
                    <div className="flex items-baseline gap-3">
                      <span
                        aria-hidden="true"
                        className="shrink-0 text-[11px] font-semibold tabular-nums text-accent/70"
                      >
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <h2 className="text-[16px] font-semibold tracking-[-0.02em] text-neutral-100 sm:text-[17px]">
                        {section.title}
                      </h2>
                    </div>
                    <div className="mt-3 space-y-3 text-sm leading-7 text-neutral-400 [&_strong]:font-semibold [&_strong]:text-neutral-200 sm:pl-8">
                      {section.body}
                    </div>
                  </section>
                ))}
              </div>
            </article>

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
          </div>
        </div>
      </main>

      <footer className="border-t border-white/[0.07]">
        <div className="container-page flex flex-col gap-6 py-8 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <Logo />
            <Disclaimer className="mt-3 max-w-sm" />
          </div>
          <nav
            aria-label="Links do rodapé"
            className="flex flex-wrap gap-x-6 gap-y-2 text-[11px] text-neutral-500"
          >
            <Link href="/" className="transition hover:text-neutral-100">
              Início
            </Link>
            <Link href="/comecar" className="transition hover:text-neutral-100">
              Criar conta
            </Link>
            <Link href="/entrar" className="transition hover:text-neutral-100">
              Entrar
            </Link>
            <Link
              href="/termos"
              aria-current="page"
              className="font-medium text-neutral-300"
            >
              Termos de Uso
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
