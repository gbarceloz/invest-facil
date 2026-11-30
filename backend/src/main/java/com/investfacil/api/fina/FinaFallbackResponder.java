package com.investfacil.api.fina;

import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.text.Normalizer;
import java.util.List;
import java.util.Locale;

@Component
public class FinaFallbackResponder {

    public record Response(String content, String intent) {
    }

    private static final Locale PT_BR = Locale.forLanguageTag("pt-BR");

    public Response respond(FinaContext context, String message) {
        String text = normalize(message);
        String name = firstName(context.name());

        if (startsWithAny(text, "oi", "ola", "bom dia", "boa tarde", "boa noite",
                "tudo bem")) {
            return new Response(greeting(context, name), "GREETING");
        }
        if (containsAny(text, "evolucao", "como estou", "progresso", "jornada", "como vou",
                "como esta minha vida", "resumo")) {
            return new Response(evolution(context, name), "EVOLUTION");
        }
        if (containsAny(text, "aporte", "contribu", "guardei", "poup", "deposito")) {
            return new Response(contributions(context, name), "CONTRIBUTIONS");
        }
        if (containsAny(text, "comportamento", "padrao", "compra", "venda", "fomo",
                "impuls", "reagir", "mercado")) {
            return new Response(behavior(context, name), "BEHAVIOR");
        }
        if (containsAny(text, "notificacao", "insight", "por que voce", "alerta", "aviso")) {
            return new Response(notification(context), "NOTIFICATION");
        }
        if (containsAny(text, "diversific", "concentra", "carteira", "posicoes")) {
            return new Response(diversification(context, name), "DIVERSIFICATION");
        }
        if (containsAny(text, "melhorar", "organizar", "o que faco", "proximo passo",
                "conselho", "orientacao", "comecar")) {
            return new Response(improve(context, name), "IMPROVE");
        }
        if (containsAny(text, "volatilidade", "risco", "oscilacao")) {
            return new Response(volatility(context), "VOLATILITY");
        }
        if (containsAny(text, "cdi", "selic", "renda fixa", "juros", "tesouro")) {
            return new Response(fixedIncome(context), "FIXED_INCOME");
        }
        if (containsAny(text, "modulo", "aula", "estudar", "aprender", "conteudo", "trilha")) {
            return new Response(learning(context), "LEARNING");
        }
        if (containsAny(text, "simulador", "paper", "carteira simulada", "simulacao")) {
            return new Response(simulator(context, name), "SIMULATOR");
        }
        if (containsAny(text, "como funciona", "onde fica", "plataforma", "invest facil",
                "navegar", "pagina", "aba")) {
            return new Response(platform(), "PLATFORM");
        }
        return new Response(fallback(context, name), "GENERAL");
    }

    private String greeting(FinaContext context, String name) {
        int contributions = context.goals().contributions90d();
        if (contributions == 0 && context.paper().orders90d() == 0
                && context.learning().completedLessons() == 0) {
            return "Oi, " + name + "! Eu sou a Fina, sua assistente financeira aqui no "
                    + "Invest Fácil. Ainda tenho poucos dados da sua jornada, mas posso "
                    + "ajudar a começar: organizar uma meta, entender seus primeiros aportes "
                    + "ou escolher uma aula. Por onde você quer começar?";
        }
        return "Oi, " + name + "! Eu sou a Fina. Já consigo acompanhar parte da sua "
                + "jornada: " + contributions + " aporte(s) nos últimos 90 dias, "
                + context.learning().completedLessons() + " aula(s) concluída(s) e "
                + context.paper().positions() + " posição(ões) na carteira simulada. "
                + "Quer olhar sua evolução, seus aportes ou sua carteira?";
    }

    private String evolution(FinaContext context, String name) {
        boolean hasAny = context.goals().total() > 0 || context.paper().orders90d() > 0
                || context.learning().completedLessons() > 0;
        if (!hasAny) {
            return "Ainda não tenho dados suficientes para montar uma leitura da sua evolução, "
                    + name + ". Você pode começar registrando uma meta, fazendo um aporte ou "
                    + "concluindo a primeira aula. A partir daí eu consigo comparar seu "
                    + "comportamento ao longo do tempo.";
        }
        StringBuilder text = new StringBuilder();
        text.append("Vou te dar uma leitura do que já existe, sem inventar nada:\n\n");
        if (context.goals().total() > 0) {
            text.append("• Metas: ").append(context.goals().total()).append(" cadastrada(s), ")
                    .append(context.goals().active()).append(" ativa(s), ")
                    .append(context.goals().progressPercent()).append("% do valor total já registrado.\n");
        }
        if (context.goals().contributions90d() > 0) {
            text.append("• Aportes: ").append(context.goals().contributions90d())
                    .append(" nos últimos 90 dias, somando ")
                    .append(money(context.goals().contributed90d())).append(".\n");
        } else if (context.goals().total() > 0) {
            text.append("• Aportes: nenhum registro nos últimos 90 dias.\n");
        }
        if (context.paper().orders90d() > 0) {
            text.append("• Simulação: ").append(context.paper().orders90d())
                    .append(" operação(ões) nos últimos 90 dias, em ")
                    .append(context.paper().positions()).append(" posição(ões).\n");
        }
        if (context.learning().totalLessons() > 0) {
            text.append("• Aprendizagem: ").append(context.learning().completedLessons())
                    .append(" de ").append(context.learning().totalLessons())
                    .append(" aulas concluídas.\n");
        }
        text.append("\nA evolução mais útil agora é observar consistência, não comparar "
                + "valores absolutos. Quer que eu detalhe algum desses pontos?");
        return text.toString();
    }

    private String contributions(FinaContext context, String name) {
        FinaContext.Goals goals = context.goals();
        if (goals.contributions90d() == 0) {
            String base = "Não encontrei aportes registrados nos últimos 90 dias"
                    + (goals.lastContributionAt() == null ? "." : ", e o último registro é de "
                    + goals.lastContributionAt() + ".");
            return base + " Se você já faz aportes fora da plataforma, pode registrá-los "
                    + "em Metas financeiras para eu acompanhar a evolução. Não vou supor "
                    + "valores que não estão aqui.";
        }
        String consistency = goals.consistent()
                ? "A regularidade chama atenção: você distribuiu os aportes por "
                + goals.contributionMonths90d() + " meses diferentes."
                : "Ainda não há regularidade suficiente para uma conclusão; os registros "
                + "estão concentrados em " + goals.contributionMonths90d() + " mês(es).";
        return "Nos últimos 90 dias você registrou " + goals.contributions90d()
                + " aporte(s), somando " + money(goals.contributed90d()) + ". "
                + consistency + " O valor total não é o único indicador: a frequência "
                + "também ajuda a construir o hábito. Quer ver como isso aparece nas suas metas?";
    }

    private String behavior(FinaContext context, String name) {
        FinaContext.Paper paper = context.paper();
        if (paper.orders90d() == 0) {
            return "Ainda não há operações suficientes na carteira simulada para eu falar "
                    + "de padrão de compra ou venda, " + name + ". Quando você registrar "
                    + "algumas operações, consigo comparar o preço de cada uma com a "
                    + "operação anterior do mesmo ativo e mostrar o que os dados sugerem.";
        }
        StringBuilder text = new StringBuilder();
        text.append("Olhando apenas a simulação e os últimos 90 dias:\n\n");
        text.append("• ").append(paper.orders90d()).append(" operação(ões): ")
                .append(paper.buys90d()).append(" compra(s) e ")
                .append(paper.sells90d()).append(" venda(s).\n");
        if (paper.buys90d() >= 3) {
            text.append("• ").append(paper.buysAfterRise()).append(" de ")
                    .append(paper.buys90d()).append(" compras vieram depois de o preço "
                            + "da operação anterior do mesmo ativo subir pelo menos 2%.\n");
        }
        if (paper.sells90d() >= 3) {
            text.append("• ").append(paper.sellsAfterDrop()).append(" de ")
                    .append(paper.sells90d()).append(" vendas vieram depois de uma queda "
                            + "de pelo menos 2% na operação anterior do mesmo ativo.\n");
        }
        boolean strong = (paper.buys90d() >= 3 && paper.buysAfterRise() * 100 / paper.buys90d() >= 60)
                || (paper.sells90d() >= 3 && paper.sellsAfterDrop() * 100 / paper.sells90d() >= 60);
        text.append("\n");
        if (strong) {
            text.append("Os dados sugerem atenção ao movimento recente do preço. Isso não "
                    + "significa que você agiu por impulso ou sentiu medo; é apenas um padrão "
                    + "para observar com mais calma antes das próximas operações.");
        } else {
            text.append("Não identifiquei um padrão forte de comprar após altas ou vender "
                    + "após quedas nesta janela. A amostra ainda é pequena; vale continuar "
                    + "observando.");
        }
        return text.toString();
    }

    private String notification(FinaContext context) {
        if (context.insights().isEmpty()) {
            return "Ainda não gerei nenhum insight sobre sua jornada. Eu só crio análises "
                    + "quando encontro dados suficientes em aportes, metas, carteira "
                    + "simulada ou aprendizagem. Se quiser, posso explicar o que ainda falta.";
        }
        FinaContext.InsightBrief latest = context.insights().get(0);
        return "O insight mais recente é “" + latest.title() + "”:\n\n"
                + latest.body() + "\n\nEle foi gerado a partir de dados reais da sua conta "
                + "e não é uma recomendação de investimento. Quer que eu detalhe a evidência "
                + "por trás dele?";
    }

    private String diversification(FinaContext context, String name) {
        FinaContext.Paper paper = context.paper();
        if (paper.positions() == 0) {
            return "Ainda não há posições na carteira simulada, " + name + ". Quando você "
                    + "registrar operações, consigo mostrar quantos ativos existem e qual "
                    + "a concentração do maior deles. Diversificação é sobre não depender "
                    + "do desempenho de um único ativo.";
        }
        String concentration = paper.topSymbol() == null ? ""
                : "O maior é " + paper.topSymbol() + ", com " + percent(paper.topPercent())
                + " do valor investido ao custo.";
        String read = paper.topPercent().compareTo(BigDecimal.valueOf(60)) >= 0
                ? "Isso indica concentração relevante na simulação."
                : "A distribuição está menos concentrada na simulação.";
        return "Sua carteira simulada tem " + paper.positions() + " posição(ões). "
                + concentration + " " + read + " Lembrando que os valores são ao custo "
                + "registrado, não cotação ao vivo, e não representam patrimônio real.";
    }

    private String improve(FinaContext context, String name) {
        List<String> steps = new java.util.ArrayList<>();
        if (!context.profile().hasProfile()) {
            steps.add("completar seu perfil financeiro no onboarding, para eu entender seus objetivos e seu ponto de partida");
        }
        if (context.goals().total() == 0) {
            steps.add("cadastrar uma meta com valor e prazo em Metas financeiras");
        }
        if (context.goals().contributions90d() < 3) {
            steps.add("registrar aportes com mais regularidade, mesmo que sejam valores pequenos");
        }
        if (context.paper().topPercent().compareTo(BigDecimal.valueOf(60)) >= 0) {
            steps.add("observar a concentração da carteira simulada e estudar diversificação");
        }
        if (context.learning().completedLessons() == 0 && context.learning().nextLessonTitle() != null) {
            steps.add("começar pela aula “" + context.learning().nextLessonTitle() + "”");
        }
        if (steps.isEmpty()) {
            steps.add("manter a regularidade e revisar suas metas periodicamente");
        }
        return "Pelo que os dados mostram, " + name + ", os próximos passos mais úteis são:\n\n"
                + steps.stream().map(step -> "• " + step).collect(java.util.stream.Collectors.joining("\n"))
                + "\n\nNão é uma ordem de investimento; é uma organização da jornada. "
                + "Quer aprofundar algum desses pontos?";
    }

    private String volatility(FinaContext context) {
        String base = "Volatilidade é a intensidade das variações de preço de um ativo ao "
                + "longo do tempo. Um ativo volátil pode subir e cair bastante em pouco tempo; "
                + "isso não significa automaticamente perda permanente, mas exige estômago e "
                + "horizonte compatíveis. Na carteira simulada, a volatilidade aparece nas "
                + "oscilações entre suas operações, não como uma previsão do futuro.";
        if (context.paper().positions() > 0) {
            base += " Hoje você tem " + context.paper().positions()
                    + " posição(ões) na simulação. Vale olhar a concentração antes de "
                    + "aumentar a exposição.";
        }
        return base;
    }

    private String fixedIncome(FinaContext context) {
        return "O CDI é uma taxa de referência do mercado brasileiro, muito usada em "
                + "investimentos de renda fixa. Muitos produtos pagam um percentual do CDI "
                + "(por exemplo, 100% do CDI). A Selic é a taxa básica de juros da economia "
                + "e influencia o CDI e outras taxas. Nenhum rendimento é garantido: "
                + "rentabilidade passada não assegura resultado futuro. Se quiser, posso "
                + "comparar esses conceitos com o que você já estudou.";
    }

    private String learning(FinaContext context) {
        FinaContext.Learning learning = context.learning();
        if (learning.totalLessons() == 0) {
            return "Ainda não tenho o catálogo de aulas carregado para montar uma "
                    + "recomendação. Você pode abrir Aprender para ver a trilha disponível.";
        }
        String next = learning.nextLessonTitle() == null
                ? "Você concluiu as aulas disponíveis; uma revisão curta ajuda a consolidar."
                : "A próxima aula da sua trilha é “" + learning.nextLessonTitle()
                + "”. Ela aparece em Aprender, na ordem recomendada.";
        return "Você concluiu " + learning.completedLessons() + " de "
                + learning.totalLessons() + " aulas (" + learning.percent() + "%). " + next
                + " Também posso explicar um conceito específico antes de você avançar.";
    }

    private String simulator(FinaContext context, String name) {
        FinaContext.Paper paper = context.paper();
        String base = "O Paper Trading é um simulador: você opera com saldo fictício, "
                + "preços registrados no momento da operação e nenhum dinheiro real é "
                + "movimentado. Serve para praticar decisões e observar comportamento, "
                + "não para prever retornos.";
        if (paper.portfolios() == 0) {
            return base + " Você ainda não criou uma carteira simulada, " + name + ".";
        }
        return base + " Hoje você tem " + paper.portfolios() + " carteira(s), "
                + paper.positions() + " posição(ões) e "
                + money(paper.equityAtCost()) + " ao custo registrado. A maior posição "
                + "representa " + percent(paper.topPercent()) + " do valor investido.";
    }

    private String platform() {
        return "Dentro do Invest Fácil, você pode usar:\n\n"
                + "• **Fina** — esta conversa, insights e notificações;\n"
                + "• **Metas financeiras** — objetivos e aportes;\n"
                + "• **Paper Trading** — carteira simulada;\n"
                + "• **Aprender** — aulas, quizzes e trilha;\n"
                + "• **Progresso** — XP, sequência e conquistas.\n\n"
                + "Se me disser o que você quer fazer, eu indico o caminho mais curto.";
    }

    private String fallback(FinaContext context, String name) {
        return "Posso te ajudar a olhar sua jornada financeira dentro do Invest Fácil, "
                + name + ". Alguns exemplos: como estão seus aportes, o que os dados da "
                + "carteira simulada sugerem, qual aula faz sentido agora, como funciona "
                + "o CDI ou por que gerei um insight. O que você quer entender melhor?";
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
