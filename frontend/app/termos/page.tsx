import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Scale } from "lucide-react";
import { Logo } from "@/components/logo";
import { SiteHeader } from "@/components/site-header";
import { Disclaimer } from "@/components/ui";

export const metadata: Metadata = {
  title: "Termos de Uso",
  description:
    "Termos de Uso da Invest Fácil: condições de acesso, uso da plataforma, simuladores, privacidade e responsabilidades.",
  openGraph: {
    title: "Termos de Uso · Invest Fácil",
    description: "Condições de acesso e utilização da plataforma Invest Fácil.",
    type: "article",
    locale: "pt_BR",
  },
};

const CONTACT_EMAIL = "investfacilexperients@gmail.com";

function Bullets({ items }: { items: string[] }) {
  return (
    <ul className="space-y-2 pt-1">
      {items.map((item) => (
        <li key={item} className="flex gap-2.5">
          <span
            aria-hidden="true"
            className="mt-[11px] h-1 w-1 shrink-0 rounded-full bg-accent/80"
          />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

function ContactEmail() {
  return (
    <p>
      <strong>E-mail:</strong>{" "}
      <a
        href={`mailto:${CONTACT_EMAIL}`}
        className="font-medium text-accent underline decoration-accent/40 underline-offset-4 transition hover:decoration-accent"
      >
        {CONTACT_EMAIL}
      </a>
    </p>
  );
}

const SECTIONS: { title: string; body: ReactNode }[] = [
  {
    title: "Sobre a Invest Fácil",
    body: (
      <>
        <p>
          A Invest Fácil é uma plataforma digital voltada à educação financeira e ao aprendizado
          sobre o funcionamento do dinheiro e do mercado financeiro.
        </p>
        <p>
          A plataforma disponibiliza conteúdos educacionais, aulas, materiais interativos,
          questionários, simuladores e ferramentas destinadas a auxiliar os usuários na compreensão
          de conceitos financeiros e de investimentos.
        </p>
        <p>
          Nosso propósito é tornar o conhecimento financeiro mais acessível, oferecendo recursos para
          que cada pessoa desenvolva sua capacidade de compreender, organizar e tomar decisões
          relacionadas à própria vida financeira.
        </p>
        <p>
          A Invest Fácil encontra-se em desenvolvimento contínuo. Novos recursos, produtos e serviços
          poderão ser incorporados à plataforma conforme sua evolução.
        </p>
        <p>
          A disponibilização de funcionalidades futuras dependerá de sua efetiva implementação, das
          condições específicas de utilização e, quando necessário, de autorizações, parcerias ou
          requisitos regulatórios aplicáveis.
        </p>
      </>
    ),
  },
  {
    title: "Natureza dos serviços e limites de atuação",
    body: (
      <>
        <p>
          Os conteúdos e ferramentas atualmente disponibilizados pela Invest Fácil possuem finalidade
          predominantemente educacional.
        </p>
        <p>
          A plataforma não deve ser interpretada como instituição financeira, banco, corretora de
          valores mobiliários, distribuidora de títulos e valores mobiliários ou instituição de
          pagamento.
        </p>
        <p>
          Salvo quando houver uma funcionalidade específica disponibilizada por meio de parceiro
          devidamente habilitado e sob condições próprias, a Invest Fácil não:
        </p>
        <Bullets
          items={[
            "Executa ordens de compra ou venda de ativos financeiros;",
            "Mantém custódia de investimentos ou recursos financeiros dos usuários;",
            "Realiza transferências bancárias em nome dos usuários;",
            "Administra carteiras de investimentos;",
            "Oferece serviços de consultoria ou assessoria de investimentos;",
            "Garante rentabilidade ou resultados financeiros.",
          ]}
        />
        <p>
          Os materiais educacionais não constituem recomendações individualizadas de investimento,
          ofertas de valores mobiliários ou instruções para aquisição ou alienação de ativos.
        </p>
        <p>
          Qualquer decisão financeira ou de investimento deverá considerar as condições particulares
          do usuário, os riscos envolvidos e, quando necessário, a orientação de profissionais
          devidamente habilitados.
        </p>
      </>
    ),
  },
  {
    title: "Cadastro e utilização da conta",
    body: (
      <>
        <p>O acesso a determinadas funcionalidades poderá depender da criação de uma conta.</p>
        <p>
          Durante o cadastro, o usuário deverá fornecer informações verdadeiras, completas e
          atualizadas, responsabilizando-se pela correção dos dados apresentados.
        </p>
        <p>
          A conta é pessoal e intransferível. O usuário deverá manter suas credenciais de acesso em
          segurança, evitando compartilhá-las com terceiros.
        </p>
        <p>
          Qualquer atividade realizada por meio da conta será considerada de responsabilidade do
          usuário, ressalvadas as situações decorrentes de falhas de segurança, acessos indevidos ou
          outras hipóteses pelas quais a Invest Fácil seja legalmente responsável.
        </p>
        <p>
          Caso identifique movimentações suspeitas, acessos não reconhecidos ou possível
          comprometimento de suas credenciais, o usuário deverá comunicar a Invest Fácil pelo canal
          de atendimento informado neste documento.
        </p>
        <p>
          A Invest Fácil poderá adotar procedimentos adicionais de verificação quando necessários
          para proteger a conta, prevenir fraudes ou cumprir obrigações legais.
        </p>
      </>
    ),
  },
  {
    title: "Regras de utilização da plataforma",
    body: (
      <>
        <p>
          O usuário compromete-se a utilizar a Invest Fácil de maneira lícita, respeitando estes
          Termos, a legislação brasileira e os direitos de terceiros.
        </p>
        <p>Não é permitido:</p>
        <Bullets
          items={[
            "Utilizar a plataforma para práticas fraudulentas, ilícitas ou que violem direitos de terceiros;",
            "Fornecer informações falsas com o objetivo de obter vantagens ou prejudicar outros usuários;",
            "Tentar acessar contas, sistemas, informações ou áreas restritas sem autorização;",
            "Interferir no funcionamento da plataforma ou comprometer sua segurança;",
            "Utilizar mecanismos automatizados para extrair, copiar ou coletar informações da plataforma sem autorização;",
            "Reproduzir, comercializar ou distribuir conteúdos protegidos sem autorização, ressalvadas as hipóteses permitidas por lei;",
            "Utilizar os serviços para disseminar códigos maliciosos, realizar ataques ou comprometer a infraestrutura tecnológica.",
          ]}
        />
        <p>
          O descumprimento dessas regras poderá resultar na adoção de medidas proporcionais à
          situação, incluindo advertência, restrição de funcionalidades ou suspensão e encerramento
          da conta, observadas a legislação aplicável e as garantias do usuário.
        </p>
      </>
    ),
  },
  {
    title: "Conteúdos educacionais e informações financeiras",
    body: (
      <>
        <p>
          A Invest Fácil disponibiliza conteúdos relacionados à educação financeira, investimentos,
          economia e funcionamento do mercado financeiro.
        </p>
        <p>
          Esses materiais têm como objetivo apresentar conceitos, explicar produtos e ampliar o
          conhecimento dos usuários.
        </p>
        <p>
          As informações disponibilizadas não devem ser consideradas completas, definitivas ou
          suficientes, por si só, para fundamentar decisões financeiras.
        </p>
        <p>
          Dados econômicos, indicadores, informações de mercado e características de produtos
          financeiros podem sofrer alterações. Sempre que necessário, o usuário deverá consultar as
          fontes oficiais e os documentos das instituições responsáveis pelos produtos ou serviços
          mencionados.
        </p>
        <p>
          A Invest Fácil busca manter seus conteúdos corretos e atualizados, mas não garante que
          todas as informações permaneçam inalteradas ou livres de imprecisões.
        </p>
      </>
    ),
  },
  {
    title: "Simuladores e operações virtuais",
    body: (
      <>
        <p>
          A plataforma poderá disponibilizar simuladores e ambientes de aprendizagem que reproduzem,
          de maneira simplificada, determinadas situações do mercado financeiro.
        </p>
        <p>
          Os valores utilizados nessas ferramentas são fictícios e destinam-se exclusivamente à
          prática e ao aprendizado.
        </p>
        <p>
          As operações realizadas em ambientes de simulação não representam transações financeiras
          reais, não movimentam recursos e não conferem ao usuário direitos sobre ativos ou valores
          mobiliários.
        </p>
        <p>
          Os resultados apresentados são hipotéticos e podem não considerar integralmente fatores
          como tributação, taxas, liquidez, custos operacionais, volatilidade e condições efetivas de
          negociação.
        </p>
        <p>
          Resultados positivos em simulações não representam garantia de desempenho futuro em
          investimentos reais.
        </p>
        <p>
          O usuário reconhece que o ambiente simulado possui limitações e não reproduz
          necessariamente todas as condições existentes no mercado.
        </p>
      </>
    ),
  },
  {
    title: "Funcionalidades de terceiros e futuras integrações",
    body: (
      <>
        <p>
          A Invest Fácil poderá, conforme sua evolução, disponibilizar funcionalidades desenvolvidas
          em conjunto com outras empresas ou que dependam de serviços externos.
        </p>
        <p>
          Essas funcionalidades poderão incluir, futuramente, ferramentas de organização financeira,
          integração com instituições financeiras, consulta de informações de investimentos, serviços
          de educação oferecidos por parceiros e ambientes de conexão entre usuários e instituições.
        </p>
        <p>
          <strong>
            Essas possibilidades não significam que tais serviços já estejam disponíveis ou sejam
            atualmente oferecidos pela Invest Fácil.
          </strong>
        </p>
        <p>
          Quando uma nova funcionalidade depender de terceiros, sua utilização poderá estar sujeita a
          condições específicas, termos adicionais, políticas de privacidade próprias e procedimentos
          de autorização.
        </p>
        <p>
          O usuário será informado sobre a natureza do serviço, os responsáveis por sua operação e as
          condições necessárias para utilizá-lo.
        </p>
        <p>
          A eventual integração com bancos, corretoras ou outras instituições não significa que a
          Invest Fácil passe a assumir as atividades reguladas ou as responsabilidades próprias
          dessas instituições.
        </p>
        <p>
          Cada serviço será disponibilizado respeitando os requisitos legais, regulatórios e de
          segurança aplicáveis à sua operação.
        </p>
      </>
    ),
  },
  {
    title: "Planos, assinaturas e pagamentos",
    body: (
      <>
        <p>
          A Invest Fácil poderá oferecer funcionalidades gratuitas e, futuramente, planos pagos ou
          serviços contratados separadamente.
        </p>
        <p>
          Quando houver planos comerciais disponíveis, as condições de contratação serão apresentadas
          antes da confirmação da assinatura, incluindo:
        </p>
        <Bullets
          items={[
            "Preço e periodicidade de cobrança;",
            "Funcionalidades incluídas;",
            "Limitações de utilização;",
            "Condições de renovação;",
            "Formas de pagamento;",
            "Procedimentos para cancelamento.",
          ]}
        />
        <p>
          A contratação de um plano pago estará sujeita às condições comerciais apresentadas no
          momento da aquisição e à legislação aplicável, inclusive às normas de proteção do
          consumidor.
        </p>
        <p>
          Eventuais alterações de preço ou de condições comerciais serão comunicadas aos assinantes
          conforme os requisitos legais.
        </p>
        <p>
          O cancelamento de uma assinatura não implica necessariamente o encerramento da conta do
          usuário, salvo quando solicitado ou quando as condições específicas do serviço determinarem
          o contrário, respeitados os direitos do consumidor.
        </p>
      </>
    ),
  },
  {
    title: "Propriedade intelectual",
    body: (
      <>
        <p>
          A marca Invest Fácil, seu nome comercial, identidade visual, elementos gráficos, interface,
          textos, materiais educacionais, vídeos, ilustrações, recursos tecnológicos e demais
          componentes da plataforma são protegidos pela legislação de propriedade intelectual.
        </p>
        <p>
          Esses elementos pertencem à Invest Fácil ou são utilizados mediante autorização de seus
          respectivos titulares.
        </p>
        <p>
          O acesso à plataforma concede ao usuário uma autorização limitada, pessoal, não exclusiva e
          intransferível para utilizar seus recursos de acordo com as finalidades previstas nestes
          Termos.
        </p>
        <p>
          Não é permitido copiar, reproduzir, modificar, distribuir, comercializar ou explorar
          economicamente os conteúdos e elementos protegidos sem autorização prévia, exceto nas
          hipóteses expressamente permitidas pela legislação.
        </p>
        <p>
          A utilização da plataforma não transfere ao usuário qualquer direito de propriedade sobre
          sua marca, tecnologia ou conteúdos.
        </p>
      </>
    ),
  },
  {
    title: "Privacidade e proteção de dados pessoais",
    body: (
      <>
        <p>
          A Invest Fácil trata dados pessoais necessários para o funcionamento da plataforma, a
          criação e administração de contas, a disponibilização de funcionalidades, a segurança dos
          serviços e o cumprimento de obrigações legais.
        </p>
        <p>
          O tratamento de dados pessoais será realizado de acordo com a Lei nº 13.709/2018 — Lei
          Geral de Proteção de Dados Pessoais (LGPD) — e demais normas aplicáveis.
        </p>
        <p>
          As informações sobre os dados coletados, finalidades de tratamento, bases legais,
          compartilhamentos, períodos de armazenamento e direitos dos titulares estão descritas em
          nossa Política de Privacidade.
        </p>
        <p>
          Quando determinada funcionalidade exigir compartilhamento de informações com terceiros ou
          envolver dados adicionais, o usuário será informado sobre as condições aplicáveis e, quando
          necessário, deverá fornecer autorização específica.
        </p>
        <p>
          A utilização da plataforma não representa uma autorização genérica para comercialização de
          dados pessoais ou compartilhamento indiscriminado de informações financeiras.
        </p>
        <p>
          O usuário poderá exercer seus direitos previstos na legislação, incluindo solicitar acesso,
          correção, informações sobre o tratamento e exclusão de dados, observadas as hipóteses
          legais de conservação.
        </p>
        <p>Solicitações relacionadas à proteção de dados poderão ser encaminhadas para:</p>
        <ContactEmail />
      </>
    ),
  },
  {
    title: "Disponibilidade e manutenção dos serviços",
    body: (
      <>
        <p>
          A Invest Fácil trabalha para manter sua plataforma disponível e em funcionamento adequado.
        </p>
        <p>
          Entretanto, poderão ocorrer interrupções temporárias decorrentes de manutenções,
          atualizações, falhas técnicas, indisponibilidade de serviços de terceiros ou situações que
          estejam fora do controle razoável da empresa.
        </p>
        <p>
          Sempre que possível, manutenções programadas e alterações que possam afetar
          significativamente a utilização da plataforma serão comunicadas aos usuários.
        </p>
        <p>
          A Invest Fácil poderá modificar, atualizar, substituir ou descontinuar funcionalidades,
          considerando aspectos técnicos, operacionais, comerciais, de segurança e exigências legais.
        </p>
        <p>
          Quando uma alteração afetar serviços contratados ou direitos dos consumidores, serão
          observadas as condições contratuais e a legislação aplicável.
        </p>
      </>
    ),
  },
  {
    title: "Responsabilidades",
    body: (
      <>
        <p>
          A Invest Fácil compromete-se a adotar medidas razoáveis para manter a segurança, a
          integridade e o funcionamento adequado de sua plataforma, bem como disponibilizar
          informações claras sobre os serviços oferecidos.
        </p>
        <p>
          O usuário é responsável pelas informações que fornece, pela utilização de sua conta e pelas
          decisões que toma com base nos conteúdos educacionais disponibilizados.
        </p>
        <p>
          A Invest Fácil não garante resultados financeiros, rentabilidade, aprovação em
          certificações, contratação profissional ou qualquer outro resultado decorrente da
          utilização dos materiais e ferramentas educacionais.
        </p>
        <p>
          A plataforma não poderá ser responsabilizada por decisões de investimento tomadas pelo
          usuário exclusivamente com base em conteúdos educacionais, ressalvadas as responsabilidades
          que lhe sejam atribuídas pela legislação.
        </p>
        <p>
          A utilização de serviços externos poderá envolver condições, riscos e responsabilidades
          próprias dos respectivos fornecedores.
        </p>
        <p>
          Nenhuma disposição destes Termos tem a finalidade de afastar direitos assegurados ao
          consumidor ou excluir responsabilidades que não possam ser limitadas pela legislação
          brasileira.
        </p>
      </>
    ),
  },
  {
    title: "Suspensão e encerramento da conta",
    body: (
      <>
        <p>
          A Invest Fácil poderá restringir ou suspender o acesso à plataforma quando identificar
          indícios de fraude, utilização indevida, violação destes Termos, riscos à segurança ou
          necessidade de cumprimento de obrigações legais.
        </p>
        <p>
          Sempre que possível, o usuário será informado sobre a medida adotada e sua justificativa.
        </p>
        <p>
          O usuário poderá deixar de utilizar a plataforma a qualquer momento e solicitar o
          encerramento de sua conta pelos canais de atendimento disponibilizados.
        </p>
        <p>
          O encerramento da conta não afasta obrigações pendentes nem elimina automaticamente
          registros e dados que precisem ser conservados por determinação legal ou para o exercício
          regular de direitos.
        </p>
        <p>
          O tratamento dessas informações continuará sujeito à legislação de proteção de dados
          pessoais.
        </p>
      </>
    ),
  },
  {
    title: "Alterações destes Termos",
    body: (
      <>
        <p>
          Estes Termos poderão ser modificados para acompanhar a evolução da Invest Fácil, a inclusão
          ou alteração de funcionalidades e eventuais mudanças na legislação.
        </p>
        <p>
          A versão vigente estará sempre disponível na plataforma, acompanhada da data de sua última
          atualização.
        </p>
        <p>
          Quando as alterações forem relevantes, os usuários poderão ser comunicados por meio de
          aviso na plataforma ou pelo endereço de e-mail cadastrado.
        </p>
        <p>
          Quando exigido pela legislação ou pela natureza da alteração, poderá ser solicitado novo
          consentimento ou aceite específico.
        </p>
      </>
    ),
  },
  {
    title: "Legislação aplicável e disposições gerais",
    body: (
      <>
        <p>Estes Termos são regidos pelas leis da República Federativa do Brasil.</p>
        <p>
          Eventuais controvérsias relacionadas à utilização da plataforma serão tratadas conforme a
          legislação aplicável, respeitadas as regras de competência e os direitos assegurados aos
          consumidores.
        </p>
        <p>
          Caso alguma disposição destes Termos seja considerada inválida ou inexigível, as demais
          permanecerão em vigor na medida permitida pela legislação.
        </p>
        <p>
          A eventual tolerância quanto ao descumprimento de alguma condição não representará renúncia
          ao direito de exigir seu cumprimento posteriormente.
        </p>
      </>
    ),
  },
  {
    title: "Contato",
    body: (
      <>
        <p>
          A Invest Fácil disponibiliza o canal abaixo para receber dúvidas, solicitações, comunicações
          e questões relacionadas à utilização da plataforma e a estes Termos de Uso.
        </p>
        <p>
          Ao entrar em contato, recomendamos que o usuário descreva sua solicitação de maneira clara,
          evitando o envio de senhas, códigos de autenticação ou outras informações confidenciais.
        </p>
        <ContactEmail />
      </>
    ),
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
            </header>

            <div className="mt-6 space-y-4 text-[13.5px] leading-7 text-neutral-400">
              <p>
                Estes Termos de Uso regulam o acesso e a utilização da plataforma Invest Fácil,
                incluindo seu site, aplicativo, conteúdos, ferramentas e demais funcionalidades
                disponibilizadas aos usuários.
              </p>
              <p>
                Ao criar uma conta, acessar ou utilizar a plataforma, você concorda com as condições
                estabelecidas neste documento. Caso não concorde com alguma disposição, recomendamos
                que não utilize os serviços.
              </p>
              <p>
                A Invest Fácil poderá atualizar estes Termos sempre que houver alterações nos
                serviços oferecidos, nas funcionalidades disponíveis ou nas condições legais
                aplicáveis. Por isso, recomendamos a consulta periódica a esta página.
              </p>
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

            <div className="mt-8 rounded-2xl border border-accent/20 bg-accent/[0.04] px-6 py-5 text-center">
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-accent">Invest Fácil</p>
              <p className="mt-2 text-[13px] leading-6 text-neutral-300">
                Educação financeira, conhecimento e tecnologia para uma relação mais consciente com
                o dinheiro.
              </p>
            </div>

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
