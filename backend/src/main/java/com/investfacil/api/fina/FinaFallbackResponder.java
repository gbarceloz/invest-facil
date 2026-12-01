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
        FinaStyle.Style style = FinaStyle.detect(message, context);

        if (isHowAreYou(text)) {
            return new Response(howAreYou(), "HOW_ARE_YOU");
        }
        if (isGreeting(text)) {
            if (isPlayfulGreeting(text)) {
                return new Response(playfulGreeting(name), "GREETING");
            }
            return new Response(greeting(context, name), "GREETING");
        }
        if (isMetaQuestion(text)) {
            return new Response(metaAnswer(), "META");
        }
        if (containsAny(text, "quem e voce", "o que voce faz", "o que voce e",
                "voce e uma ia", "voce e um robo", "se apresente", "qual seu nome")) {
            return new Response(aboutFina(), "ABOUT");
        }
        if (containsAny(text, "vlw", "tamo junto", "daora", "kkk", "haha",
                "curti", "top", "voce e legal", "tu e")) {
            return new Response(rapport(name), "RAPPORT");
        }
        if (containsAny(text, "obrigad", "valeu", "agradec")) {
            return new Response(thanks(), "THANKS");
        }
        if (containsAny(text, "tchau", "ate mais", "ate logo", "falamos depois",
                "por enquanto e isso")) {
            return new Response(bye(name), "GOODBYE");
        }
        if (isBanter(text)) {
            return new Response(banter(text), "BANTER");
        }

        boolean explicitTopic = containsAny(text, "cdi", "selic", "volatilidade",
                "risco", "diversific", "reserva", "juros", "inflacao", "liquidez",
                "acao", "acoes", "fii", "bitcoin", "cripto", "blockchain", "fundo",
                "orcamento", "divida", "cartao", "meta", "aporte", "carteira", "aula");
        if (!explicitTopic && lastTopic(history) != null
                && (isFollowUp(text) || isStyleRequest(text))) {
            String topic = lastTopic(history);
            Response followUp = followUp(topic, context, name, style);
            if (followUp != null) return followUp;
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
            Response concept = concept(context, text, name, style);
            if (concept != null) return concept;
        }
        if (knowledge != null && !knowledge.isEmpty() && knowledgeQuestion(text)) {
            return new Response(knowledgeAnswer(knowledge, context, style), "KNOWLEDGE");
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

    private static boolean isMetaQuestion(String text) {
        return containsAny(text, "como voce foi criada", "como voce foi criado",
                "como foi criada", "como foi criado", "qual modelo", "qual api",
                "usa api", "usou api", "chatgpt", "chat gpt", "gemini", "openai",
                "quem te criou", "quem criou voce", "como funciona por dentro",
                "qual tecnologia", "voce e uma llm");
    }

    private String metaAnswer() {
        return "Não vou entrar em detalhes de como fui construída; isso não agrega pro seu "
                + "dia. O que importa é o que consigo fazer aqui: olhar sua jornada, seus "
                + "aportes, metas, simulação e aulas. Quer testar alguma coisa?";
    }

    private static boolean isBanter(String text) {
        return containsAny(text, "resenha", "six seven", "six ou seven", "seis sete",
                "testar o gato", "falar de outras coisas", "falar sobre outras coisas",
                "nao sobre financas", "assunto aleatorio", "fofoca", "piada", "meme",
                "futebol", "filme", "serie", "musica");
    }

    private String banter(String text) {
        if (text.contains("resenha")) {
            return "Não tem resenha nenhuma aqui, só eu e você. Se quiser algo mais leve, "
                    + "posso puxar como está seu mês na plataforma.";
        }
        if (text.contains("six") || text.contains("seis sete") || text.contains("gato")) {
            if (text.contains("voce e six") || text.contains("six ou seven")
                    || text.contains("seis ou sete")) {
                return "Sete. E você, quer falar de dinheiro ou só testar o gato?";
            }
            return "“Six seven” é gíria de internet, não um número pra calcular. Finanças eu "
                    + "falo em número de verdade: aportes, metas, simulação. Quer ver como está "
                    + "seu mês por aqui?";
        }
        if (text.contains("outras coisas") || text.contains("nao sobre financas")) {
            return "Pode falar, te escuto. Só um aviso: fora de finanças eu ajudo com o que é "
                    + "geral, mas não sou um amigo de conversa longa. Se for algo da sua "
                    + "jornada por aqui ou de finanças, eu resolvo.";
        }
        return "Kkkk boa. Mas ó, fora de finanças eu não sou um amigo de conversa longa. Se "
                + "quiser, a gente volta para sua jornada: aportes, metas, simulação ou aulas. "
                + "Qual você quer olhar?";
    }

    private String playfulGreeting(String name) {
        return "Oi, " + name + "! Kkkk esse tanto de \"oi\" me pegou. 😄 Tudo bem? "
                + "Quer falar de alguma coisa ou só dar um alô?";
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

    private String rapport(String name) {
        return "Kkkk tamo junto, " + name + "! 😄 Pode perguntar qualquer coisa, por mais "
                + "básica que pareça. A gente aprende um passo de cada vez, sem complicar. "
                + "Tamo junto nessa caminhada. 💪";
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
        return evolution(context, null);
    }

    private String evolution(FinaContext context, FinaStyle.Style style) {
        if (!hasAnyData(context)) {
            String normal = "Ainda tenho pouco para falar do seu desempenho. Se você registrar "
                    + "uma meta, um aporte ou concluir uma aula, eu começo a acompanhar sua "
                    + "evolução de verdade. Quer começar por onde?";
            String child = "Ainda não tenho muita coisa para analisar. É como um joguinho "
                    + "novo: quando você registra uma meta, um aporte ou conclui uma aula, "
                    + "eu começo a te mostrar seu progresso. Quer dar o primeiro passo?";
            return styled(normal, child, normal, style);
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
        String normal = "Seu desempenho por aqui está em construção. Pelo que os dados "
                + "mostram, " + data + ". O ponto mais forte é " + strength(context)
                + ". O que pede mais atenção agora é " + attention(context)
                + ". Quer que eu detalhe algum desses pontos?";
        String child = "Pensando no seu desempenho como um joguinho: " + data
                + ". O ponto forte é " + strength(context) + ". O próximo passo é "
                + attention(context) + ". Quer que eu te explique com calma?";
        String summary = "Resumo do seu desempenho: " + data + ". Ponto forte: "
                + strength(context) + ". Atenção: " + attention(context) + ".";
        return styled(normal, child, summary, style);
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
        return diversification(context, null);
    }

    private String diversification(FinaContext context, FinaStyle.Style style) {
        FinaContext.Paper paper = context.paper();
        if (paper.positions() == 0) {
            String normal = "Ainda não há posições na carteira simulada. Quando você começar, "
                    + "posso mostrar quantos ativos existem e qual a concentração do maior. "
                    + "Diversificação é não depender do desempenho de um único ativo.";
            String child = "Diversificar é não colocar todos os ovos na mesma cesta. Assim, "
                    + "se uma coisa vai mal, as outras podem equilibrar. Sua carteira "
                    + "simulada ainda está vazia; quando você começar, eu te mostro como "
                    + "espalhar melhor.";
            String summary = "Diversificar é espalhar o dinheiro para não depender de um único "
                    + "ativo. A carteira simulada ainda está vazia.";
            return styled(normal, child, summary, style);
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
        String normal = "Sua carteira simulada tem "
                + plural(paper.positions(), "posição", "posições") + "." + top + " "
                + read + " Vale lembrar que os valores são ao custo registrado, não cotação "
                + "ao vivo, e não são patrimônio real. Quer entender o que isso significa "
                + "na prática?";
        String child = "Pense em várias cestas: se você tem " 
                + plural(paper.positions(), "posição", "posições")
                + ", um ativo ruim não afunda tudo. A maior posição é "
                + percent(paper.topPercent()) + " do valor. Mesmo assim, é simulação, "
                + "não dinheiro real.";
        String summary = "Sua carteira simulada tem "
                + plural(paper.positions(), "posição", "posições")
                + "; a maior é " + percent(paper.topPercent())
                + " do valor. " + read;
        return styled(normal, child, summary, style);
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

    private String volatility(FinaContext context, FinaStyle.Style style) {
        String normal = "Volatilidade é a intensidade das variações de preço de um ativo ao "
                + "longo do tempo. Um ativo volátil pode subir e cair bastante em pouco tempo; "
                + "isso não significa perda permanente, mas pede horizonte e estômago "
                + "compatíveis. Na simulação, você vê isso nas variações entre suas operações, "
                + "não como previsão do futuro.";
        if (context.paper().positions() > 0) {
            normal += " Hoje você tem "
                    + plural(context.paper().positions(), "posição", "posições")
                    + "; vale olhar a concentração antes de aumentar a exposição.";
        }
        String child = "Volatilidade é como um brinquedo que sobe e desce bastante. O preço "
                + "de um investimento pode balançar sem parar; isso não quer dizer que você "
                + "perdeu para sempre. Quem investe precisa de tempo e de estômago para "
                + "aguentar a montanha-russa.";
        String summary = "Volatilidade é o quanto o preço de um ativo oscila. Ela não prevê "
                + "o futuro; é uma medida de risco.";
        return styled(normal, child, summary, style);
    }

    private String fixedIncome(FinaStyle.Style style) {
        String normal = "O CDI é uma taxa de referência muito usada na renda fixa; muitos "
                + "produtos pagam um percentual dela (100% do CDI, por exemplo). A Selic é a "
                + "taxa básica de juros da economia e influencia o CDI e outras taxas. Nenhum "
                + "rendimento é garantido, e rentabilidade passada não assegura resultado "
                + "futuro. Quer que eu compare com algum produto ou com o que você já estudou?";
        String child = "Imagine que você empresta R$ 100 para o banco. 💰 Ele devolve os "
                + "R$ 100 e um dinheirinho extra como recompensa. O CDI é uma régua que ajuda "
                + "a medir esse extra. Se um investimento paga 100% do CDI, ele paga a régua "
                + "inteira; 80% paga um pouco menos. Não é garantia de ganho, tá? Quer um "
                + "exemplo com outro valor?";
        String summary = "CDI é uma taxa de referência da renda fixa. A Selic é a taxa básica "
                + "de juros e influencia o CDI. Produtos costumam pagar um percentual do CDI, "
                + "mas não há garantia de rendimento.";
        return styled(normal, child, summary, style);
    }

    private String compoundInterest(FinaStyle.Style style) {
        String normal = "Juros compostos são juros que incidem sobre o valor inicial e também "
                + "sobre os juros acumulados. Por isso, o tempo costuma pesar mais do que "
                + "parece no resultado final. Quer ver uma simulação com um valor e um prazo?";
        String child = "É como uma bola de neve: o dinheiro rende, e o rendimento também passa "
                + "a render. Quanto mais tempo, maior a bola. Quer ver um exemplo com R$ 100?";
        String summary = "Juros compostos são juros sobre juros. O tempo é o ingrediente "
                + "principal; não é garantia de retorno.";
        return styled(normal, child, summary, style);
    }

    private String inflation(FinaStyle.Style style) {
        String normal = "Inflação é o aumento generalizado dos preços ao longo do tempo; na "
                + "prática, ela corrói o poder de compra do dinheiro parado. Por isso, olhar só "
                + "o valor nominal de um investimento pode enganar: o que importa é o ganho "
                + "acima da inflação. Quer entender como isso aparece na renda fixa?";
        String child = "É como se o dinheiro ficasse menor com o tempo: o que você comprava "
                + "com R$ 100 hoje pode custar mais amanhã. Investir é tentar fazer o dinheiro "
                + "crescer mais do que os preços sobem.";
        String summary = "Inflação é a alta generalizada dos preços; ela reduz o poder de "
                + "compra. O que importa é o ganho acima da inflação.";
        return styled(normal, child, summary, style);
    }

    private String liquidity(FinaStyle.Style style) {
        String normal = "Liquidez é a facilidade de transformar um investimento em dinheiro "
                + "sem perder valor ou pagar custos altos. Um produto com liquidez diária "
                + "permite resgatar a qualquer momento; outro pode exigir carência ou prazo. "
                + "Antes de escolher, vale comparar liquidez, risco e prazo. Quer aplicar isso "
                + "à sua reserva?";
        String child = "Liquidez é a facilidade de tirar o dinheiro de volta. Se você pode "
                + "resgatar hoje, tem liquidez diária; se precisa esperar meses, tem menos "
                + "liquidez. Para emergência, facilidade de resgate importa muito.";
        String summary = "Liquidez é a facilidade de resgatar o dinheiro. Reserva de "
                + "emergência pede liquidez e segurança antes de rentabilidade.";
        return styled(normal, child, summary, style);
    }

    private String emergencyReserve(FinaStyle.Style style) {
        String normal = "A reserva de emergência é um valor separado para imprevistos — "
                + "desemprego, saúde, consertos —, com liquidez e segurança antes de buscar "
                + "rentabilidade. O tamanho ideal depende dos seus custos fixos e da sua "
                + "situação, não de uma regra única. Quer olhar como está a sua?";
        String child = "É um dinheirinho guardado para quando acontece um imprevisto, como "
                + "um conserto ou uma demissão. Ele fica em um lugar fácil de tirar e não é "
                + "para investir em coisa arriscada. Quer começar a montar o seu?";
        String summary = "Reserva de emergência é dinheiro para imprevistos, com liquidez e "
                + "segurança. O tamanho depende dos seus custos fixos.";
        return styled(normal, child, summary, style);
    }

    private String stocks(FinaStyle.Style style) {
        String normal = "Ações são pequenas partes de empresas negociadas na bolsa; o preço "
                + "oscila com resultados, expectativas e humor do mercado. FIIs são fundos que "
                + "investem em imóveis ou papéis imobiliários e distribuem parte do resultado. "
                + "Nos dois casos, há risco e nenhuma garantia de retorno. Quer entender a "
                + "diferença entre eles?";
        String child = "Uma ação é como um pedacinho de uma empresa: se ela cresce, seu "
                + "pedacinho pode valer mais; se ela vai mal, pode valer menos. Um FII é um "
                + "grupo que compra imóveis ou papéis de imóveis e divide o aluguel entre as "
                + "pessoas. Os dois podem oscilar, sem garantia.";
        String summary = "Ações são partes de empresas; FIIs investem em imóveis. Os dois "
                + "oscilam e não têm garantia de retorno.";
        return styled(normal, child, summary, style);
    }

    private String crypto(FinaStyle.Style style) {
        String normal = "Criptoativos como o Bitcoin são ativos digitais com preço muito "
                + "volátil e riscos próprios, como custódia, liquidez e regulação. Não existe "
                + "garantia de valorização, e a oscilação pode ser intensa. Se você quiser "
                + "estudar o tema, posso explicar os conceitos com calma, sem recomendação de "
                + "compra.";
        String child = "Cripto é um dinheiro digital que pode subir e descer muito rápido. "
                + "Não é garantido que vai valer mais; tem risco de segurança e de regra "
                + "mudando. Se quiser, a gente estuda com calma, sem pressa de comprar.";
        String summary = "Criptoativos são digitais e muito voláteis. Há riscos de custódia, "
                + "liquidez e regulação; não há garantia de valorização.";
        return styled(normal, child, summary, style);
    }

    private String investing(FinaStyle.Style style) {
        String normal = "Investir é colocar dinheiro em algo com a expectativa de retorno "
                + "futuro, aceitando algum risco. Antes de escolher o produto, costuma fazer "
                + "sentido organizar reserva de emergência, dívidas caras e objetivos. Quer "
                + "começar por algum desses pontos?";
        String child = "Investir é colocar o dinheiro para trabalhar por você, em vez de "
                + "deixar parado. Mas antes é bom ter uma reserva para imprevistos e quitar "
                + "dívidas caras. Quer começar pela reserva?";
        String summary = "Investir é aceitar risco para tentar um retorno futuro. Antes, "
                + "organize reserva, dívidas caras e objetivos.";
        return styled(normal, child, summary, style);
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

    private Response followUp(String topic, FinaContext context, String name,
                              FinaStyle.Style style) {
        return switch (topic) {
            case "CONTRIBUTIONS" -> new Response(contributions(context), "CONTRIBUTIONS");
            case "GOALS" -> new Response(goals(context), "GOALS");
            case "EVOLUTION" -> new Response(evolution(context, style), "EVOLUTION");
            case "DIVERSIFICATION" -> new Response(
                    diversification(context, style), "DIVERSIFICATION");
            case "BEHAVIOR" -> new Response(behavior(context), "BEHAVIOR");
            case "LEARNING" -> new Response(learning(context), "LEARNING");
            case "SIMULATOR" -> new Response(simulator(context, name), "SIMULATOR");
            case "VOLATILITY" -> new Response(volatility(context, style), "VOLATILITY");
            case "FIXED_INCOME" -> new Response(fixedIncome(style), "FIXED_INCOME");
            case "INSIGHT" -> new Response(insight(context), "INSIGHT");
            case "KNOWLEDGE" -> new Response(
                    "Sobre o tema que conversamos, posso explicar de um jeito mais simples. "
                            + "Qual ponto você quer entender melhor?", "KNOWLEDGE_FOLLOWUP");
            case "RECOMMENDATION" -> new Response(
                    "Não faço recomendação individual porque não conheço seus objetivos, "
                            + "prazo e disposição a risco por inteiro. Posso te ajudar a "
                            + "organizar esses critérios. Quer começar por qual?",
                    "RECOMMENDATION_FOLLOWUP");
            case "EMPATHY" -> new Response(
                    "Estou aqui. Se quiser, olhamos uma coisa de cada vez: uma dívida, uma "
                            + "meta ou só o que você tem hoje. Por onde faz sentido começar?",
                    "EMPATHY_FOLLOWUP");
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
                                   FinaContext context, FinaStyle.Style style) {
        FinaKnowledgeService.KnowledgeHit top = hits.get(0);
        String normalizedTitle = normalize(top.title());
        StringBuilder text = new StringBuilder();
        if ("FONTE".equals(top.kind())) {
            text.append(top.excerpt().strip());
            if (!text.toString().endsWith(".") && !text.toString().endsWith("!")
                    && !text.toString().endsWith("?")) {
                text.append(".");
            }
            text.append(" Fonte: ").append(top.url()).append(".");
            text.append(" Quer que eu aprofunde?");
            return text.toString();
        }
        String excerpt = top.excerpt().strip();
        if (style != null && (style.level() == FinaStyle.Level.CHILD || style.summary())) {
            excerpt = firstSentences(excerpt, 2);
        }
        if (style != null && style.level() == FinaStyle.Level.CHILD) {
            text.append("Vou te explicar de um jeito simples. ");
        } else if (normalizedTitle.startsWith("o que") || normalizedTitle.startsWith("como")
                || normalizedTitle.startsWith("por que")) {
            text.append("Vou te explicar. ");
        } else {
            text.append("Sobre ").append(top.title()).append(": ");
        }
        text.append(excerpt);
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

    private Response concept(FinaContext context, String text, String name,
                             FinaStyle.Style style) {
        if (containsAny(text, "juros compostos", "compostos")) {
            return new Response(compoundInterest(style), "COMPOUND_INTEREST");
        }
        if (containsAny(text, "inflacao")) {
            return new Response(inflation(style), "INFLATION");
        }
        if (containsAny(text, "liquidez")) {
            return new Response(liquidity(style), "LIQUIDITY");
        }
        if (containsAny(text, "reserva de emergencia", "emergencia")) {
            return new Response(emergencyReserve(style), "EMERGENCY");
        }
        if (containsAny(text, "volatilidade", "risco", "oscilacao")) {
            return new Response(volatility(context, style), "VOLATILITY");
        }
        if (containsAny(text, "cdi", "selic", "renda fixa", "juros", "tesouro",
                "cdb", "lci", "lca")) {
            return new Response(fixedIncome(style), "FIXED_INCOME");
        }
        if (containsAny(text, "bitcoin", "cripto", "ethereum", "moeda digital")) {
            return new Response(crypto(style), "CRYPTO");
        }
        if (containsAny(text, "acao", "acoes", "bolsa", "fii", "fundos imobiliarios")) {
            return new Response(stocks(style), "STOCKS");
        }
        if (containsAny(text, "diversific", "concentra")) {
            return new Response(diversification(context, style), "DIVERSIFICATION");
        }
        if (containsAny(text, "investir", "investimento")) {
            return new Response(investing(style), "INVESTING");
        }
        return null;
    }

    private static boolean conceptQuestion(String text) {
        return containsAny(text, "o que e", "o que sao", "como funciona", "me explica",
                "me explique", "explica", "explique", "significa", "diferenca entre");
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

    private static boolean isStyleRequest(String text) {
        return containsAny(text, "crianca", "5 anos", "cinco anos", "dez anos",
                "como se eu fosse", "bem simples", "mais simples", "sem termos",
                "resumido", "resuma", "resumida", "poucas palavras", "curto",
                "detalhado", "a fundo", "com exemplo", "explique melhor",
                "explique", "explica melhor", "tecnico");
    }

    private static boolean isGreeting(String text) {
        if (startsWithAny(text, "oi", "ola", "bom dia", "boa tarde", "eai", "e ai",
                "opa", "hey", "tudo bem")) {
            return true;
        }
        String compact = text.replaceAll("[^a-z]", "");
        return compact.matches("^(oi){2,}$") || compact.matches("^(ola){2,}$")
                || compact.matches("^o+i+$") || compact.equals("oie")
                || compact.startsWith("eae") || compact.startsWith("salve");
    }

    private static boolean isPlayfulGreeting(String text) {
        String compact = text.replaceAll("[^a-z]", "");
        return compact.matches("^(oi){2,}$") || compact.matches("^o+i+$");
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

    private static String styled(String normal, String child, String summary,
                                 FinaStyle.Style style) {
        if (style == null) return normal;
        if (style.level() == FinaStyle.Level.CHILD) return child;
        if (style.summary()) return summary;
        return normal;
    }

    private static String firstSentences(String text, int limit) {
        if (text == null || text.isBlank()) return "";
        String[] parts = text.split("(?<=[.!?])\\s+");
        StringBuilder result = new StringBuilder();
        for (int i = 0; i < Math.min(limit, parts.length); i++) {
            result.append(parts[i]).append(" ");
        }
        return result.toString().trim();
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
