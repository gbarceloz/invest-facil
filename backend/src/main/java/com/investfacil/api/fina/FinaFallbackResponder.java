package com.investfacil.api.fina;

import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.text.Normalizer;
import java.time.Instant;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * Respostas determinísticas usadas quando não há modelo de linguagem
 * configurado ou quando o provedor falha. A intenção aqui não é imitar um LLM,
 * mas conversar de forma natural com os dados reais — sem menus de bot, sem
 * repetir o nome a cada frase e sem inventar números.
 */
@Component
public class FinaFallbackResponder {

    public record Response(String content, String intent) {
    }

    private static final Locale PT_BR = Locale.forLanguageTag("pt-BR");
    private static final DateTimeFormatter DAY = DateTimeFormatter.ofPattern("dd/MM/yyyy");

    public Response respond(FinaContext context, String message) {
        return respond(context, message, List.of(), List.of());
    }

    public Response respond(FinaContext context, String message,
                            List<FinaMessage> history) {
        return respond(context, message, history, List.of());
    }

    public Response respond(FinaContext context, String message,
                            List<FinaMessage> history,
                            List<FinaKnowledgeService.KnowledgeHit> knowledge) {
        String text = normalize(message);
        String name = firstName(context.name());

        if (isHowAreYou(text)) {
            return new Response(howAreYou(), "HOW_ARE_YOU");
        }
        if (isGreeting(text)) {
            return new Response(greeting(context, name), "GREETING");
        }
        if (containsAny(text, "quem e voce", "o que voce faz", "o que voce e",
                "voce e uma ia", "voce e um robo", "se apresente", "qual seu nome")) {
            return new Response(aboutFina(), "ABOUT");
        }
        if (containsAny(text, "obrigad", "valeu", "agradec")) {
            return new Response(thanks(), "THANKS");
        }
        if (containsAny(text, "tchau", "ate mais", "ate logo", "falamos depois",
                "por enquanto e isso")) {
            return new Response(bye(name), "GOODBYE");
        }

        if (isFollowUp(text)) {
            String topic = lastTopic(history);
            if (topic != null) {
                Response followUp = followUp(topic, context, name);
                if (followUp != null) return followUp;
            }
        }

        if (containsAny(text, "meta", "objetivo", "aposentadoria", "comprar uma casa",
                "comprar casa", "viagem dos sonhos", "minha reserva", "quanto falta",
                "quanto preciso")) {
            return new Response(goals(context), "GOALS");
        }
        if (containsAny(text, "aporte", "contribu", "guardei", "poupei", "deposito",
                "investi por mes", "investimento mensal")) {
            return new Response(contributions(context), "CONTRIBUTIONS");
        }
        if (containsAny(text, "evolucao", "como estou", "progresso", "jornada",
                "como vou", "resumo", "panorama", "como estou indo", "desempenho",
                "resultado", "estou indo", "desenvolvimento", "como estou na",
                "minha situacao", "meu desempenho")) {
            return new Response(evolution(context), "EVOLUTION");
        }
        if (containsAny(text, "diversific", "concentra", "carteira", "posicoes",
                "posicao", "alocacao")) {
            return new Response(diversification(context), "DIVERSIFICATION");
        }
        if (containsAny(text, "ansioso", "ansiedade", "preocupado", "preocupada",
                "medo", "triste", "desanimado", "desanimada", "frustrado",
                "frustrada", "estressado", "estressada")) {
            return new Response(empathy(), "EMPATHY");
        }
        if (containsAny(text, "comportamento", "padrao", "compra", "venda", "fomo",
                "impuls", "reagir")) {
            return new Response(behavior(context), "BEHAVIOR");
        }
        if (containsAny(text, "notificacao", "insight", "por que voce", "alerta",
                "aviso", "analise que voce")) {
            return new Response(insight(context), "INSIGHT");
        }
        if (containsAny(text, "modulo", "aula", "estudar", "aprender", "conteudo",
                "trilha", "curso", "quiz", "o que estudo", "estudar hoje")) {
            return new Response(learning(context), "LEARNING");
        }
        if (containsAny(text, "simulador", "paper", "carteira simulada", "simulacao",
                "saldo ficticio")) {
            return new Response(simulator(context, name), "SIMULATOR");
        }
        if (containsAny(text, "perfil", "onboarding", "questionario", "cadastro")) {
            return new Response(profile(context), "PROFILE");
        }
        if (containsAny(text, "como funciona a plataforma", "onde fica", "plataforma",
                "invest facil", "navegar", "pagina", "aba")) {
            return new Response(platform(), "PLATFORM");
        }
        if (containsAny(text, "qual investimento", "melhor investimento",
                "o que comprar", "onde investir", "onde invisto", "me recomenda",
                "recomendacao", "qual acao comprar", "qual cripto comprar",
                "o que faco com meu dinheiro", "qual o melhor")) {
            return new Response(recommendation(), "RECOMMENDATION");
        }

        if (conceptQuestion(text)) {
            Response concept = concept(context, text, name);
            if (concept != null) return concept;
        }
        if (knowledge != null && !knowledge.isEmpty() && knowledgeQuestion(text)) {
            return new Response(knowledgeAnswer(knowledge, context), "KNOWLEDGE");
        }
        if (containsAny(text, "melhorar", "organizar", "o que faco", "proximo passo",
                "conselho", "orientacao", "comecar", "por onde", "me ajuda",
                "me ajude", "dica")) {
            return new Response(improve(context, name), "IMPROVE");
        }
        if (conceptQuestion(text)) {
            return new Response(conceptFallback(), "CONCEPT");
        }

        return new Response(general(context, name), "GENERAL");
    }

    private String greeting(FinaContext context, String name) {
        if (!hasActivity(context)) {
            return "Oi, " + name + "! Tudo bem? Ainda estou começando a conhecer sua jornada "
                    + "por aqui. Me conta: o que você quer entender hoje?";
        }
        if (context.goals().lastContributionAt() != null) {
            long days = daysSince(context.goals().lastContributionAt());
            String when = days <= 0 ? "hoje" : days == 1 ? "ontem" : "há " + days + " dias";
            return "Oi, " + name + "! Tudo bem? Vi que seu último aporte foi " + when
                    + ". Quer olhar como isso está refletindo na sua meta, ou prefere "
                    + "falar de outra coisa?";
        }
        if (context.learning().completedLessons() > 0) {
            return "Oi, " + name + "! Tudo bem? Você já concluiu "
                    + plural(context.learning().completedLessons(), "aula", "aulas")
                    + " por aqui. Quer continuar de onde parou ou olhar outra parte "
                    + "da sua jornada?";
        }
        return "Oi, " + name + "! Tudo bem? Vi que você já começou a montar sua jornada "
                + "por aqui. Quer olhar suas metas, a simulação ou alguma dúvida sobre "
                + "investimentos?";
    }

    private String howAreYou() {
        return "Estou bem, obrigada por perguntar! Por aqui está tudo em ordem. E você, "
                + "como está se sentindo com seus investimentos hoje? Se quiser, posso olhar "
                + "sua jornada e conversar sobre o que aparecer, sem julgamentos.";
    }

    private String aboutFina() {
        return "Sou a Fina, a assistente financeira do Invest Fácil. Acompanho sua jornada "
                + "por aqui — metas, aportes, simulação e aulas — e tento transformar isso em "
                + "conversa útil, sem promessa de retorno. Também posso explicar conceitos de "
                + "investimento. O que você quer saber?";
    }

    private String empathy() {
        return "Parece que isso está pesando. Respira. Finanças podem assustar, mas dá para "
                + "olhar uma coisa de cada vez. Se quiser, começamos pelo que está mais "
                + "urgente para você: uma dívida, uma meta ou só entender o que você tem hoje.";
    }

    private String recommendation() {
        return "Não faço recomendação individual de investimento — isso depende dos seus "
                + "objetivos, prazo, risco e liquidez. O que posso fazer é te ajudar a organizar "
                + "esses critérios e entender o que cada produto faz. Quer começar pelo seu "
                + "objetivo principal?";
    }

    private String thanks() {
        return "Imagina! Se surgir outra dúvida, é só chamar. Quer que eu te ajude a pensar "
                + "no próximo passo?";
    }

    private String bye(String name) {
        return "Até mais, " + name + "! Quando voltar, é só continuar de onde paramos.";
    }

    private String goals(FinaContext context) {
        FinaContext.Goals goals = context.goals();
        if (goals.total() == 0) {
            return "Ainda não vejo metas cadastradas por aqui. Se você tiver um objetivo — "
                    + "reserva, viagem, aposentadoria —, posso te ajudar a organizar valor e "
                    + "prazo. Quer começar por um?";
        }
        FinaContext.Goal main = goals.items().stream()
                .filter(goal -> "ACTIVE".equals(goal.status()))
                .findFirst().orElse(null);
        if (main == null) {
            return "Você tem " + plural(goals.total(), "meta cadastrada", "metas cadastradas")
                    + ", mas nenhuma ativa agora. Quer reativar alguma ou criar uma nova?";
        }
        String projection;
        if (main.targetDate() == null) {
            projection = "Ela ainda não tem prazo; se você definir uma data, consigo projetar "
                    + "o ritmo.";
        } else if (main.projectedCompletionDate() == null) {
            projection = "Ainda não tenho aportes suficientes para projetar quando ela termina.";
        } else if (main.projectedCompletionDate().isAfter(main.targetDate())) {
            projection = "No ritmo atual, a projeção é concluir em "
                    + date(main.projectedCompletionDate()) + ", depois do prazo que você "
                    + "definiu (" + date(main.targetDate()) + ").";
        } else {
            projection = "No ritmo atual, a projeção é concluir até "
                    + date(main.projectedCompletionDate()) + ", dentro do prazo.";
        }
        String multiple = goals.active() > 1
                ? " Você tem " + plural(goals.active(), "meta ativa", "metas ativas")
                + ", com " + goals.progressPercent() + "% do valor total."
                : "";
        return "Sua meta “" + main.title() + "” está em " + main.progressPercent()
                + "%, com " + money(main.currentAmount()) + " de "
                + money(main.targetAmount()) + ". " + projection + multiple
                + " Quer ajustar o valor, o prazo ou a frequência dos aportes?";
    }

    private String contributions(FinaContext context) {
        FinaContext.Goals goals = context.goals();
        if (goals.contributionsTotal() == 0) {
            return "Não encontrei aportes registrados. Se você já investe por fora, pode "
                    + "registrar em Metas para eu acompanhar a evolução. Não vou supor valores "
                    + "que não estão aqui.";
        }
        String last = goals.lastContributionAt() == null ? ""
                : " Seu último aporte foi " + relativeDay(goals.lastContributionAt()) + ".";
        String months = plural(goals.contributionMonthsTotal(), "mês", "meses");
        String consistency = goals.contributionMonthsTotal() >= 2
                ? " A distribuição por " + months + " mostra alguma regularidade, e isso "
                + "costuma importar mais do que o valor absoluto."
                : " A amostra ainda é curta; com mais alguns meses, consigo falar de "
                + "consistência com mais segurança.";
        return "Desde que você entrou, você registrou "
                + plural(goals.contributionsTotal(), "aporte", "aportes")
                + ", somando " + money(goals.contributedTotal()) + " em " + months + "."
                + last + consistency + " Quer ver como isso está aparecendo na sua meta?";
    }

    private String evolution(FinaContext context) {
        if (!hasAnyData(context)) {
            return "Ainda tenho pouco para falar do seu desempenho. Se você registrar uma "
                    + "meta, um aporte ou concluir uma aula, eu começo a acompanhar sua "
                    + "evolução de verdade. Quer começar por onde?";
        }
        FinaContext.Goals goals = context.goals();
        FinaContext.Paper paper = context.paper();
        FinaContext.Learning learning = context.learning();
        StringBuilder data = new StringBuilder();
        if (goals.total() > 0) {
            data.append("você tem ").append(plural(goals.total(), "meta", "metas"))
                    .append(", com ").append(goals.progressPercent())
                    .append("% do valor total; ");
        }
        if (goals.contributionsTotal() > 0) {
            data.append("foram ").append(plural(goals.contributionsTotal(),
                            "aporte", "aportes"))
                    .append(" desde que entrou, somando ")
                    .append(money(goals.contributedTotal())).append("; ");
        } else {
            data.append("ainda não há aportes registrados; ");
        }
        data.append("na simulação, são ")
                .append(plural(paper.positions(), "posição", "posições"));
        if (paper.ordersTotal() > 0) {
            data.append(" e ").append(plural(paper.ordersTotal(),
                    "operação", "operações"));
        }
        if (learning.totalLessons() > 0) {
            data.append("; e você concluiu ").append(learning.completedLessons())
                    .append(" de ")
                    .append(plural(learning.totalLessons(), "aula", "aulas"));
        }
        return "Seu desempenho por aqui está em construção. Pelo que os dados mostram, "
                + data + ". O ponto mais forte é " + strength(context)
                + ". O que pede mais atenção agora é " + attention(context)
                + ". Quer que eu detalhe algum desses pontos?";
    }

    private String strength(FinaContext context) {
        if (context.goals().contributionsTotal() >= 3
                && context.goals().contributionMonthsTotal() >= 2) {
            return "a constância dos seus aportes";
        }
        if (context.learning().completedLessons() > 0) {
            return "o avanço na trilha de aulas";
        }
        if (context.goals().total() > 0) {
            return "a clareza de ter uma meta cadastrada";
        }
        if (context.paper().ordersTotal() > 0) {
            return "a prática na simulação";
        }
        return "o primeiro passo de olhar sua jornada";
    }

    private String attention(FinaContext context) {
        if (context.goals().total() == 0) {
            return "cadastrar uma meta para dar direção";
        }
        if (context.goals().contributionsTotal() == 0) {
            return "começar a registrar seus aportes";
        }
        if (context.goals().lastContributionAt() != null
                && daysSince(context.goals().lastContributionAt()) > 45) {
            return "retomar a rotina de aportes";
        }
        if (context.paper().topPercent() != null
                && context.paper().topPercent().compareTo(BigDecimal.valueOf(60)) >= 0) {
            return "olhar a concentração da carteira simulada";
        }
        if (context.learning().completedLessons() == 0) {
            return "começar a trilha de aulas";
        }
        return "manter o ritmo e revisar as metas de tempos em tempos";
    }

    private String behavior(FinaContext context) {
        FinaContext.Paper paper = context.paper();
        if (paper.orders90d() == 0) {
            return "Ainda não há operações suficientes na simulação para eu falar de padrão. "
                    + "Quando você fizer algumas, consigo comparar o preço de cada uma com a "
                    + "operação anterior do mesmo ativo e te mostrar o que os dados sugerem.";
        }
        List<String> patterns = new ArrayList<>();
        if (paper.buys90d() >= 3
                && ratio(paper.buysAfterRise(), paper.buys90d()) >= 60) {
            patterns.add("Boa parte das compras veio depois de o preço da operação anterior "
                    + "subir pelo menos 2%.");
        }
        if (paper.sells90d() >= 3
                && ratio(paper.sellsAfterDrop(), paper.sells90d()) >= 60) {
            patterns.add("Boa parte das vendas veio depois de uma queda de pelo menos 2% na "
                    + "operação anterior do mesmo ativo.");
        }
        String read = patterns.isEmpty()
                ? "Não vi um padrão forte de comprar após altas ou vender após quedas nesta "
                + "janela; a amostra ainda é pequena."
                : String.join(" ", patterns);
        return "Na simulação, nos últimos 90 dias, você fez "
                + plural(paper.orders90d(), "operação", "operações") + ": "
                + plural(paper.buys90d(), "compra", "compras") + " e "
                + plural(paper.sells90d(), "venda", "vendas") + ". " + read
                + " Isso é uma leitura descritiva, não um diagnóstico. "
                + "Quer que eu detalhe as compras ou as vendas?";
    }

    private String diversification(FinaContext context) {
        FinaContext.Paper paper = context.paper();
        if (paper.positions() == 0) {
            return "Ainda não há posições na carteira simulada. Quando você começar, posso "
                    + "mostrar quantos ativos existem e qual a concentração do maior. "
                    + "Diversificação é não depender do desempenho de um único ativo.";
        }
        String read;
        if (paper.topPercent().compareTo(BigDecimal.valueOf(60)) >= 0) {
            read = "Isso mostra uma concentração relevante na simulação.";
        } else if (paper.topPercent().compareTo(BigDecimal.valueOf(40)) >= 0) {
            read = "Ainda há uma concentração moderada.";
        } else {
            read = "A distribuição está razoavelmente pulverizada.";
        }
        String top = paper.topSymbol() == null ? ""
                : " A maior é " + paper.topSymbol() + ", com " + percent(paper.topPercent())
                + " do valor investido ao custo.";
        return "Sua carteira simulada tem "
                + plural(paper.positions(), "posição", "posições") + "." + top + " "
                + read + " Vale lembrar que os valores são ao custo registrado, não cotação "
                + "ao vivo, e não são patrimônio real. Quer entender o que isso significa "
                + "na prática?";
    }

    private String learning(FinaContext context) {
        FinaContext.Learning learning = context.learning();
        if (learning.totalLessons() == 0) {
            return "Ainda não tenho o catálogo de aulas carregado. Você pode abrir Aprender "
                    + "para ver a trilha disponível.";
        }
        String next = learning.nextLessonTitle() == null
                ? "Você concluiu as aulas disponíveis; uma revisão curta ajuda a consolidar."
                : "A próxima da trilha é “" + learning.nextLessonTitle() + "”.";
        return "Você concluiu " + learning.completedLessons() + " de "
                + plural(learning.totalLessons(), "aula", "aulas") + " ("
                + learning.percent() + "%). " + next
                + " Se quiser, posso explicar o conceito antes de você começar.";
    }

    private String simulator(FinaContext context, String name) {
        String base = "O Paper Trading é um simulador: você opera com saldo fictício, preços "
                + "registrados no momento da operação e nenhum dinheiro real é movimentado. "
                + "Serve para praticar decisões e observar comportamento, não para prever "
                + "retornos.";
        FinaContext.Paper paper = context.paper();
        if (paper.portfolios() == 0) {
            return base + " Você ainda não criou uma carteira simulada, " + name
                    + ". Quer começar?";
        }
        return base + " Hoje você tem "
                + plural(paper.portfolios(), "carteira", "carteiras") + ", "
                + plural(paper.positions(), "posição", "posições") + " e "
                + money(paper.equityAtCost())
                + " ao custo registrado. A maior posição representa "
                + percent(paper.topPercent()) + " do valor investido.";
    }

    private String insight(FinaContext context) {
        if (context.insights().isEmpty()) {
            return "Ainda não gerei nenhuma análise sobre sua jornada. Eu só falo quando "
                    + "encontro dados suficientes em aportes, metas, simulação ou aulas. "
                    + "Se quiser, posso te dizer o que ainda falta.";
        }
        FinaContext.InsightBrief latest = context.insights().get(0);
        return "A última análise que fiz foi sobre “" + latest.title() + "”: "
                + latest.body() + " Ela veio de dados reais da sua conta e não é uma "
                + "recomendação. Quer que eu explique a evidência por trás dela?";
    }

    private String improve(FinaContext context, String name) {
        List<String> steps = new ArrayList<>();
        if (!context.profile().hasProfile()) {
            steps.add("completar seu perfil financeiro");
        }
        if (context.goals().total() == 0) {
            steps.add("cadastrar uma meta com valor e prazo");
        }
        if (context.goals().contributionsTotal() < 3) {
            steps.add("registrar aportes com mais regularidade");
        }
        if (context.paper().topPercent() != null
                && context.paper().topPercent().compareTo(BigDecimal.valueOf(60)) >= 0) {
            steps.add("olhar a concentração da carteira simulada");
        }
        if (context.learning().completedLessons() == 0
                && context.learning().nextLessonTitle() != null) {
            steps.add("começar pela aula “" + context.learning().nextLessonTitle() + "”");
        }
        if (steps.isEmpty()) {
            return "Pelo que vejo, " + name + ", o mais útil agora é manter a regularidade e "
                    + "revisar suas metas de tempos em tempos. Quer marcar uma revisão?";
        }
        return "Pelo que vejo, eu começaria por " + humanList(steps)
                + ". Não é uma ordem de investimento; é uma organização da jornada. "
                + "Quer aprofundar algum desses pontos?";
    }

    private String profile(FinaContext context) {
        if (context.profile().hasProfile()) {
            return "Seu perfil financeiro já está completo. Uso o que você declarou — momento, "
                    + "conhecimento e objetivos — para deixar a conversa mais útil, sem "
                    + "julgamentos. Quer revisar alguma resposta?";
        }
        return "Ainda não tenho seu perfil financeiro. Se você completar o onboarding, consigo "
                + "entender seu ponto de partida e personalizar melhor a conversa. Quer fazer "
                + "isso agora?";
    }

    private String platform() {
        return "Dentro do Invest Fácil, você encontra suas metas em Metas financeiras, a "
                + "carteira fictícia em Paper Trading, as aulas em Aprender e seu histórico "
                + "em Progresso. Se me disser o que quer fazer, eu te digo o caminho mais curto.";
    }

    private String volatility(FinaContext context) {
        String base = "Volatilidade é a intensidade das variações de preço de um ativo ao "
                + "longo do tempo. Um ativo volátil pode subir e cair bastante em pouco tempo; "
                + "isso não significa perda permanente, mas pede horizonte e estômago "
                + "compatíveis. Na simulação, você vê isso nas variações entre suas operações, "
                + "não como previsão do futuro.";
        if (context.paper().positions() > 0) {
            base += " Hoje você tem " + context.paper().positions()
                    + " posição(ões); vale olhar a concentração antes de aumentar a exposição.";
        }
        return base;
    }

    private String fixedIncome() {
        return "O CDI é uma taxa de referência muito usada na renda fixa; muitos produtos pagam "
                + "um percentual dela (100% do CDI, por exemplo). A Selic é a taxa básica de "
                + "juros da economia e influencia o CDI e outras taxas. Nenhum rendimento é "
                + "garantido, e rentabilidade passada não assegura resultado futuro. Quer que "
                + "eu compare com algum produto ou com o que você já estudou?";
    }

    private String compoundInterest() {
        return "Juros compostos são juros que incidem sobre o valor inicial e também sobre os "
                + "juros acumulados. Por isso, o tempo costuma pesar mais do que parece no "
                + "resultado final. Quer ver uma simulação com um valor e um prazo?";
    }

    private String inflation() {
        return "Inflação é o aumento generalizado dos preços ao longo do tempo; na prática, "
                + "ela corrói o poder de compra do dinheiro parado. Por isso, olhar só o valor "
                + "nominal de um investimento pode enganar: o que importa é o ganho acima da "
                + "inflação. Quer entender como isso aparece na renda fixa?";
    }

    private String liquidity() {
        return "Liquidez é a facilidade de transformar um investimento em dinheiro sem perder "
                + "valor ou pagar custos altos. Um produto com liquidez diária permite resgatar "
                + "a qualquer momento; outro pode exigir carência ou prazo. Antes de escolher, "
                + "vale comparar liquidez, risco e prazo. Quer aplicar isso à sua reserva?";
    }

    private String emergencyReserve() {
        return "A reserva de emergência é um valor separado para imprevistos — desemprego, "
                + "saúde, consertos —, com liquidez e segurança antes de buscar rentabilidade. "
                + "O tamanho ideal depende dos seus custos fixos e da sua situação, não de uma "
                + "regra única. Quer olhar como está a sua?";
    }

    private String stocks() {
        return "Ações são pequenas partes de empresas negociadas na bolsa; o preço oscila com "
                + "resultados, expectativas e humor do mercado. FIIs são fundos que investem em "
                + "imóveis ou papéis imobiliários e distribuem parte do resultado. Nos dois "
                + "casos, há risco e nenhuma garantia de retorno. Quer entender a diferença "
                + "entre eles?";
    }

    private String crypto() {
        return "Criptoativos como o Bitcoin são ativos digitais com preço muito volátil e "
                + "riscos próprios, como custódia, liquidez e regulação. Não existe garantia de "
                + "valorização, e a oscilação pode ser intensa. Se você quiser estudar o tema, "
                + "posso explicar os conceitos com calma, sem recomendação de compra.";
    }

    private String investing() {
        return "Investir é colocar dinheiro em algo com a expectativa de retorno futuro, "
                + "aceitando algum risco. Antes de escolher o produto, costuma fazer sentido "
                + "organizar reserva de emergência, dívidas caras e objetivos. Quer começar "
                + "por algum desses pontos?";
    }

    private String conceptFallback() {
        return "Consigo explicar conceitos como CDI, Selic, volatilidade, liquidez, inflação, "
                + "renda fixa, ações, FIIs e reserva de emergência. Qual deles você quer "
                + "entender?";
    }

    private String general(FinaContext context, String name) {
        if (!hasAnyData(context)) {
            return "Não tenho certeza se entendi. Pode reformular? Se for sobre sua jornada "
                    + "por aqui ou sobre algum conceito de investimento, eu consigo te ajudar.";
        }
        return "Não tenho certeza se peguei o que você quis dizer, " + name + ". Pode "
                + "reformular? Se for sobre sua jornada — aportes, metas, simulação, aulas — "
                + "ou sobre algum investimento, eu te acompanho por aqui.";
    }

    private Response followUp(String topic, FinaContext context, String name) {
        return switch (topic) {
            case "CONTRIBUTIONS" -> new Response(contributions(context), "CONTRIBUTIONS");
            case "GOALS" -> new Response(goals(context), "GOALS");
            case "EVOLUTION" -> new Response(evolution(context), "EVOLUTION");
            case "DIVERSIFICATION" -> new Response(diversification(context), "DIVERSIFICATION");
            case "BEHAVIOR" -> new Response(behavior(context), "BEHAVIOR");
            case "LEARNING" -> new Response(learning(context), "LEARNING");
            case "SIMULATOR" -> new Response(simulator(context, name), "SIMULATOR");
            case "VOLATILITY" -> new Response(volatility(context), "VOLATILITY");
            case "FIXED_INCOME" -> new Response(fixedIncome(), "FIXED_INCOME");
            case "INSIGHT" -> new Response(insight(context), "INSIGHT");
            case "HOW_ARE_YOU", "GREETING" -> new Response(
                    "Agora podemos olhar o que você quiser da sua jornada. Me diz o que "
                            + "está mais presente: uma meta, seus aportes, a simulação ou "
                            + "alguma dúvida?", "GREETING_FOLLOWUP");
            case "ABOUT" -> new Response(
                    "Se quiser, podemos começar por algo concreto da sua jornada. "
                            + "O que você quer olhar?", "ABOUT_FOLLOWUP");
            default -> null;
        };
    }

    private String knowledgeAnswer(List<FinaKnowledgeService.KnowledgeHit> hits,
                                   FinaContext context) {
        FinaKnowledgeService.KnowledgeHit top = hits.get(0);
        String normalizedTitle = normalize(top.title());
        StringBuilder text = new StringBuilder();
        if (normalizedTitle.startsWith("o que") || normalizedTitle.startsWith("como")
                || normalizedTitle.startsWith("por que")) {
            text.append("Vou te explicar. ");
        } else {
            text.append("Sobre ").append(top.title()).append(": ");
        }
        text.append(top.excerpt().strip());
        if (!text.toString().endsWith(".") && !text.toString().endsWith("!")
                && !text.toString().endsWith("?")) {
            text.append(".");
        }
        if ("AULA".equals(top.kind())) {
            text.append(" Isso aparece na aula “").append(top.title()).append("”.");
        } else if ("ARTIGO".equals(top.kind())) {
            text.append(" Isso está no artigo “").append(top.title()).append("”.");
        }
        if ((normalizedTitle.contains("diversific") || normalizedTitle.contains("carteira"))
                && context.paper().positions() > 0) {
            text.append(" Na sua carteira simulada, a maior posição é ")
                    .append(context.paper().topSymbol()).append(", com ")
                    .append(percent(context.paper().topPercent()))
                    .append(" do valor ao custo.");
        }
        text.append(" Quer que eu aprofunde ou veja como isso aparece na sua jornada?");
        return text.toString();
    }

    private static boolean knowledgeQuestion(String text) {
        return conceptQuestion(text) || containsAny(text, "aula", "conteudo", "aprender",
                "estudar", "artigo", "livro", "blockchain", "fundo", "fundos",
                "tesouro", "renda fixa", "bitcoin", "cripto", "acao", "acoes",
                "fii", "inflacao", "juros", "reserva", "diversificacao",
                "volatilidade", "risco", "cdi", "selic", "orcamento", "gasto",
                "gastar", "divida", "cartao", "credito", "poupanca", "mesada",
                "salario", "economizar", "economia");
    }

    private Response concept(FinaContext context, String text, String name) {
        if (containsAny(text, "juros compostos", "compostos")) {
            return new Response(compoundInterest(), "COMPOUND_INTEREST");
        }
        if (containsAny(text, "inflacao")) {
            return new Response(inflation(), "INFLATION");
        }
        if (containsAny(text, "liquidez")) {
            return new Response(liquidity(), "LIQUIDITY");
        }
        if (containsAny(text, "reserva de emergencia", "emergencia")) {
            return new Response(emergencyReserve(), "EMERGENCY");
        }
        if (containsAny(text, "volatilidade", "risco", "oscilacao")) {
            return new Response(volatility(context), "VOLATILITY");
        }
        if (containsAny(text, "cdi", "selic", "renda fixa", "juros", "tesouro",
                "cdb", "lci", "lca")) {
            return new Response(fixedIncome(), "FIXED_INCOME");
        }
        if (containsAny(text, "bitcoin", "cripto", "ethereum", "moeda digital")) {
            return new Response(crypto(), "CRYPTO");
        }
        if (containsAny(text, "acao", "acoes", "bolsa", "fii", "fundos imobiliarios")) {
            return new Response(stocks(), "STOCKS");
        }
        if (containsAny(text, "diversific", "concentra")) {
            return new Response(diversification(context), "DIVERSIFICATION");
        }
        if (containsAny(text, "investir", "investimento")) {
            return new Response(investing(), "INVESTING");
        }
        return null;
    }

    private static boolean conceptQuestion(String text) {
        return containsAny(text, "o que e", "o que sao", "como funciona", "me explica",
                "significa", "diferenca entre");
    }

    private static String lastTopic(List<FinaMessage> history) {
        if (history == null || history.isEmpty()) return null;
        for (int i = history.size() - 1; i >= 0; i--) {
            FinaMessage message = history.get(i);
            if (!"ASSISTANT".equals(message.getRole())) continue;
            Map<String, Object> metadata = message.getMetadata();
            if (metadata != null && metadata.get("intent") instanceof String intent
                    && !"LLM".equals(intent) && !"GENERAL".equals(intent)
                    && !"OUT_OF_SCOPE".equals(intent)
                    && !"JAILBREAK_REDIRECT".equals(intent)) {
                return intent;
            }
            String text = normalize(message.getContent());
            if (containsAny(text, "aporte", "contribu")) return "CONTRIBUTIONS";
            if (containsAny(text, "meta", "objetivo")) return "GOALS";
            if (containsAny(text, "carteira", "diversific", "concentra")) return "DIVERSIFICATION";
            if (containsAny(text, "aula", "trilha")) return "LEARNING";
            if (containsAny(text, "volatilidade", "risco")) return "VOLATILITY";
            if (containsAny(text, "cdi", "selic")) return "FIXED_INCOME";
            if (containsAny(text, "simula")) return "SIMULATOR";
            if (containsAny(text, "opera", "compra", "venda")) return "BEHAVIOR";
            if (containsAny(text, "insight", "analise")) return "INSIGHT";
        }
        return null;
    }

    private static boolean isFollowUp(String text) {
        if (text.length() > 48) return false;
        return containsAny(text, "e agora", "por que", "porque", "como assim", "entao",
                "e ai", "me explica melhor", "detalha", "continua", "sim", "nao",
                "isso", "e eu", "certo", "certo?", "hum");
    }

    private static boolean isGreeting(String text) {
        return startsWithAny(text, "oi", "ola", "bom dia", "boa tarde", "eai", "e ai",
                "opa", "hey", "tudo bem");
    }

    private static boolean isHowAreYou(String text) {
        return containsAny(text, "como voce esta", "como vc esta", "tudo bem com voce",
                "como vai voce", "como vai vc", "como voce ta", "como vc ta");
    }

    private static boolean hasAnyData(FinaContext context) {
        return hasActivity(context) || context.profile().hasProfile();
    }

    private static boolean hasActivity(FinaContext context) {
        return context.goals().total() > 0 || context.goals().contributionsTotal() > 0
                || context.paper().ordersTotal() > 0
                || context.learning().completedLessons() > 0;
    }

    private static long daysSince(Instant instant) {
        if (instant == null) return 0;
        return Math.max(0, ChronoUnit.DAYS.between(instant, Instant.now()));
    }

    private static String relativeDay(Instant instant) {
        long days = daysSince(instant);
        if (days <= 0) return "hoje";
        if (days == 1) return "ontem";
        return "há " + days + " dias";
    }

    private static String date(LocalDate date) {
        return date == null ? "—" : date.format(DAY);
    }

    private static int ratio(int part, int total) {
        return total == 0 ? 0 : (part * 100) / total;
    }

    private static String humanList(List<String> items) {
        if (items.isEmpty()) return "";
        if (items.size() == 1) return items.get(0);
        if (items.size() == 2) return items.get(0) + " e " + items.get(1);
        return String.join(", ", items.subList(0, items.size() - 1))
                + " e " + items.get(items.size() - 1);
    }

    private static String plural(int value, String singular, String plural) {
        return value + " " + (value == 1 ? singular : plural);
    }

    private static boolean containsAny(String text, String... terms) {
        for (String term : terms) {
            if (text.contains(term)) return true;
        }
        return false;
    }

    private static boolean startsWithAny(String text, String... terms) {
        for (String term : terms) {
            if (text.equals(term) || text.startsWith(term + " ")) return true;
        }
        return false;
    }

    private static String normalize(String value) {
        String lower = value == null ? "" : value.toLowerCase(Locale.ROOT);
        return Normalizer.normalize(lower, Normalizer.Form.NFD)
                .replaceAll("\\p{M}+", "")
                .replaceAll("[^a-z0-9\\s]", " ")
                .replaceAll("\\s+", " ")
                .trim();
    }

    private static String firstName(String name) {
        if (name == null || name.isBlank()) return "você";
        return name.trim().split("\\s+")[0];
    }

    private static String money(BigDecimal value) {
        return value == null ? "R$ 0,00" : String.format(PT_BR, "R$ %,.2f", value);
    }

    private static String percent(BigDecimal value) {
        return value == null ? "0%" : String.format(PT_BR, "%.1f%%", value);
    }
}
