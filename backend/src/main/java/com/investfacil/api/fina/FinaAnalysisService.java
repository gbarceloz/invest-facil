package com.investfacil.api.fina;

import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * Regras determinísticas de análise. Nenhuma métrica é inventada pela IA:
 * a IA, quando configurada, apenas interpreta este recorte em linguagem natural.
 *
 * <p>As análises rodam sozinhas em três cadências. O usuário não escolhe
 * frequência: a Fina observa desde a entrada na plataforma e gera leituras
 * diárias, semanais e mensais quando há dados suficientes.</p>
 */
@Service
public class FinaAnalysisService {

    private static final BigDecimal HUNDRED = BigDecimal.valueOf(100);
    private static final Locale PT_BR = Locale.forLanguageTag("pt-BR");

    public List<FinaInsightDraft> analyze(FinaContext context) {
        return analyze(context, FinaInsightPeriod.MONTHLY);
    }

    public List<FinaInsightDraft> analyze(FinaContext context, FinaInsightPeriod period) {
        List<FinaInsightDraft> drafts = new ArrayList<>();
        LocalDate today = LocalDate.now(ZoneOffset.UTC);
        LocalDate since = today.minusDays(90);
        String monthKey = YearMonth.from(today).toString();
        String quarterKey = quarter(today);

        contributionConsistency(context, drafts, since, today, quarterKey);
        contributionGap(context, drafts, today, monthKey);
        paperConcentration(context, drafts, since, today, monthKey);
        paperDiversification(context, drafts, since, today, monthKey);
        buyAfterRise(context, drafts, since, today, monthKey);
        sellAfterDrop(context, drafts, since, today, monthKey);
        learningGap(context, drafts, since, today, monthKey);
        goalProjection(context, drafts, today, monthKey);
        periodSummary(context, drafts, period, today);

        return drafts.stream().limit(10).toList();
    }

    private void periodSummary(FinaContext context, List<FinaInsightDraft> drafts,
                               FinaInsightPeriod period, LocalDate today) {
        if (context.daysSinceJoin() < period.minimumDaysSinceJoin()) return;
        boolean hasData = context.goals().total() > 0
                || context.goals().contributionsTotal() > 0
                || context.paper().ordersTotal() > 0
                || context.learning().completedLessons() > 0;
        if (!hasData) return;

        boolean activeToday = isToday(context.goals().lastContributionAt(), today)
                || isToday(context.paper().lastOrderAt(), today);
        if (period == FinaInsightPeriod.DAILY && !activeToday) return;

        String kind = period.name() + "_SUMMARY";
        String title = switch (period) {
            case DAILY -> "Seu dia na jornada";
            case WEEKLY -> "Fechamento da semana";
            case MONTHLY -> "Fechamento do mês";
        };
        String body = summaryBody(context, period, today);
        Map<String, Object> evidence = new LinkedHashMap<>();
        evidence.put("period", period.name());
        evidence.put("daysSinceJoin", context.daysSinceJoin());
        evidence.put("contributionsTotal", context.goals().contributionsTotal());
        evidence.put("contributedTotal", context.goals().contributedTotal());
        evidence.put("ordersTotal", context.paper().ordersTotal());
        evidence.put("completedLessons", context.learning().completedLessons());
        evidence.put("goalProgressPercent", context.goals().progressPercent());
        evidence.put("basis", "Dados registrados desde a entrada na plataforma; "
                + "carteira simulada ao custo, sem cotação ao vivo.");

        drafts.add(new FinaInsightDraft(kind,
                context.goals().progressPercent() > 0 ? "POSITIVE" : "INFO",
                title, body, evidence, "summary-" + period.key(today),
                periodStart(period, today), today));
    }

    private String summaryBody(FinaContext context, FinaInsightPeriod period,
                               LocalDate today) {
        StringBuilder text = new StringBuilder();
        text.append(switch (period) {
            case DAILY -> "Hoje você movimentou sua jornada. ";
            case WEEKLY -> "Fechando a semana: ";
            case MONTHLY -> "Fechando o mês: ";
        });
        text.append("desde que você entrou no Invest Fácil, há ")
                .append(context.daysSinceJoin())
                .append(context.daysSinceJoin() == 1 ? " dia, " : " dias, ");

        int contributions = context.goals().contributionsTotal();
        if (contributions == 0) {
            text.append("ainda não há aportes registrados. ");
        } else {
            text.append("você registrou ")
                    .append(plural(contributions, "aporte", "aportes"))
                    .append(", somando ").append(money(context.goals().contributedTotal()))
                    .append(" em ")
                    .append(plural(context.goals().contributionMonthsTotal(),
                            "mês", "meses"))
                    .append(". ");
        }

        if (context.goals().active() > 0) {
            text.append("Você tem ")
                    .append(plural(context.goals().active(),
                            "meta ativa", "metas ativas"))
                    .append(", que juntas estão em ")
                    .append(context.goals().progressPercent())
                    .append("% do valor total. ");
        }

        if (context.paper().ordersTotal() > 0) {
            text.append("Na simulação, são ")
                    .append(plural(context.paper().positions(),
                            "posição", "posições"))
                    .append(" e ")
                    .append(plural(context.paper().ordersTotal(),
                            "operação registrada", "operações registradas"))
                    .append(". ");
        } else {
            text.append("A carteira simulada ainda não tem operações. ");
        }

        if (context.learning().totalLessons() > 0) {
            text.append("Você concluiu ").append(context.learning().completedLessons())
                    .append(" de ")
                    .append(plural(context.learning().totalLessons(), "aula", "aulas"))
                    .append(".");
        }

        if (period == FinaInsightPeriod.DAILY && isToday(context.goals().lastContributionAt(), today)) {
            text.append(" O aporte de hoje já entra nesse retrato.");
        } else if (period == FinaInsightPeriod.DAILY
                && isToday(context.paper().lastOrderAt(), today)) {
            text.append(" A operação de hoje já entra nesse retrato.");
        }
        text.append(" É um retrato do que existe hoje, sem projeção de retorno.");
        return text.toString();
    }

    private void contributionConsistency(FinaContext context, List<FinaInsightDraft> drafts,
                                         LocalDate since, LocalDate today, String quarterKey) {
        FinaContext.Goals goals = context.goals();
        if (goals.contributionsTotal() < 3 || goals.contributionMonthsTotal() < 2) return;
        Map<String, Object> evidence = new LinkedHashMap<>();
        evidence.put("contributions", goals.contributionsTotal());
        evidence.put("monthsWithContributions", goals.contributionMonthsTotal());
        evidence.put("totalContributed", goals.contributedTotal());
        evidence.put("window", "desde a entrada na plataforma");
        drafts.add(new FinaInsightDraft(
                "CONTRIBUTION_CONSISTENCY", "POSITIVE",
                "Sua constância nos aportes",
                "Desde que você entrou, você registrou "
                        + plural(goals.contributionsTotal(), "aporte", "aportes")
                        + " em " + plural(goals.contributionMonthsTotal(), "mês", "meses")
                        + ", somando " + money(goals.contributedTotal())
                        + ". Mesmo sem aumentar o valor, a regularidade é um comportamento "
                        + "importante para quem está construindo patrimônio.",
                evidence, "contribution-consistency:" + quarterKey, since, today));
    }

    private void contributionGap(FinaContext context, List<FinaInsightDraft> drafts,
                                 LocalDate today, String monthKey) {
        Instant last = context.goals().lastContributionAt();
        if (last == null) return;
        long days = ChronoUnit.DAYS.between(last, Instant.now());
        if (days < 45) return;
        Map<String, Object> evidence = new LinkedHashMap<>();
        evidence.put("lastContributionAt", last);
        evidence.put("daysSinceLastContribution", days);
        drafts.add(new FinaInsightDraft(
                "CONTRIBUTION_GAP", "ATTENTION",
                "Uma pausa na rotina de aportes",
                "Seu último aporte registrado foi há " + days + " dias. Pode ser apenas "
                        + "uma pausa; se fizer sentido, uma contribuição pequena já ajuda a "
                        + "retomar o hábito e a acompanhar a evolução da sua meta.",
                evidence, "contribution-gap:" + monthKey,
                LocalDate.ofInstant(last, ZoneOffset.UTC), today));
    }

    private void paperConcentration(FinaContext context, List<FinaInsightDraft> drafts,
                                    LocalDate since, LocalDate today, String monthKey) {
        FinaContext.Paper paper = context.paper();
        if (paper.positions() == 0 || paper.topSymbol() == null
                || paper.topPercent().compareTo(BigDecimal.valueOf(60)) < 0) {
            return;
        }
        Map<String, Object> evidence = new LinkedHashMap<>();
        evidence.put("topSymbol", paper.topSymbol());
        evidence.put("topPercent", paper.topPercent());
        evidence.put("positions", paper.positions());
        evidence.put("basis", paper.basis());
        drafts.add(new FinaInsightDraft(
                "PAPER_CONCENTRATION", "ATTENTION",
                "Concentração na carteira simulada",
                "Na sua carteira simulada, " + percent(paper.topPercent())
                        + " do valor investido ao custo está em " + paper.topSymbol()
                        + ". Isso aumenta a exposição ao desempenho de um único ativo. "
                        + "Não é uma recomendação; é um ponto para observar com calma.",
                evidence, "paper-concentration:" + paper.topSymbol() + ":" + monthKey,
                since, today));
    }

    private void paperDiversification(FinaContext context, List<FinaInsightDraft> drafts,
                                      LocalDate since, LocalDate today, String monthKey) {
        FinaContext.Paper paper = context.paper();
        if (paper.positions() < 4 || paper.topPercent().compareTo(BigDecimal.valueOf(40)) > 0) {
            return;
        }
        Map<String, Object> evidence = new LinkedHashMap<>();
        evidence.put("positions", paper.positions());
        evidence.put("topSymbol", paper.topSymbol());
        evidence.put("topPercent", paper.topPercent());
        evidence.put("basis", paper.basis());
        drafts.add(new FinaInsightDraft(
                "PAPER_DIVERSIFICATION", "POSITIVE",
                "Sua diversificação na simulação",
                "Você tem " + paper.positions() + " ativos na carteira simulada e nenhum "
                        + "passa de " + percent(paper.topPercent()) + " do valor investido ao custo. "
                        + "Essa distribuição reduz a dependência de um único desempenho.",
                evidence, "paper-diversification:" + monthKey, since, today));
    }

    private void buyAfterRise(FinaContext context, List<FinaInsightDraft> drafts,
                              LocalDate since, LocalDate today, String monthKey) {
        FinaContext.Paper paper = context.paper();
        if (paper.buys90d() < 3) return;
        BigDecimal ratio = BigDecimal.valueOf(paper.buysAfterRise())
                .multiply(HUNDRED)
                .divide(BigDecimal.valueOf(paper.buys90d()), 1, RoundingMode.HALF_UP);
        if (ratio.compareTo(BigDecimal.valueOf(60)) < 0) return;
        Map<String, Object> evidence = new LinkedHashMap<>();
        evidence.put("buys", paper.buys90d());
        evidence.put("buysAfterRise", paper.buysAfterRise());
        evidence.put("ratioPercent", ratio);
        evidence.put("rule", "preço da compra >= preço da operação anterior do mesmo ativo + 2%");
        evidence.put("basis", paper.basis());
        drafts.add(new FinaInsightDraft(
                "BUY_AFTER_RISE", "ATTENTION",
                "Compras após valorização",
                "Na simulação, " + paper.buysAfterRise() + " de " + paper.buys90d()
                        + " compras vieram depois de o preço da operação anterior do mesmo "
                        + "ativo subir pelo menos 2%. Os dados sugerem atenção ao movimento "
                        + "recente do preço; não é uma conclusão sobre intenção ou emoção.",
                evidence, "buy-after-rise:" + monthKey, since, today));
    }

    private void sellAfterDrop(FinaContext context, List<FinaInsightDraft> drafts,
                               LocalDate since, LocalDate today, String monthKey) {
        FinaContext.Paper paper = context.paper();
        if (paper.sells90d() < 3) return;
        BigDecimal ratio = BigDecimal.valueOf(paper.sellsAfterDrop())
                .multiply(HUNDRED)
                .divide(BigDecimal.valueOf(paper.sells90d()), 1, RoundingMode.HALF_UP);
        if (ratio.compareTo(BigDecimal.valueOf(60)) < 0) return;
        Map<String, Object> evidence = new LinkedHashMap<>();
        evidence.put("sells", paper.sells90d());
        evidence.put("sellsAfterDrop", paper.sellsAfterDrop());
        evidence.put("ratioPercent", ratio);
        evidence.put("rule", "preço da venda <= preço da operação anterior do mesmo ativo - 2%");
        evidence.put("basis", paper.basis());
        drafts.add(new FinaInsightDraft(
                "SELL_AFTER_DROP", "ATTENTION",
                "Vendas após queda",
                "Na simulação, " + paper.sellsAfterDrop() + " de " + paper.sells90d()
                        + " vendas vieram depois de o preço da operação anterior do mesmo "
                        + "ativo cair pelo menos 2%. Vale observar se esse padrão se repete "
                        + "antes de tomar novas decisões.",
                evidence, "sell-after-drop:" + monthKey, since, today));
    }

    private void learningGap(FinaContext context, List<FinaInsightDraft> drafts,
                             LocalDate since, LocalDate today, String monthKey) {
        FinaContext.Paper paper = context.paper();
        FinaContext.Learning learning = context.learning();
        if (paper.ordersTotal() < 3 || learning.completedLessons() > 2
                || learning.nextLessonTitle() == null) {
            return;
        }
        Map<String, Object> evidence = new LinkedHashMap<>();
        evidence.put("ordersTotal", paper.ordersTotal());
        evidence.put("completedLessons", learning.completedLessons());
        evidence.put("nextLesson", learning.nextLessonTitle());
        evidence.put("nextLessonSlug", learning.nextLessonSlug());
        drafts.add(new FinaInsightDraft(
                "LEARNING_GAP", "INFO",
                "Praticando antes da base",
                "Você já registrou "
                        + plural(paper.ordersTotal(), "operação", "operações")
                        + " na simulação e concluiu "
                        + plural(learning.completedLessons(), "aula", "aulas")
                        + ". O conteúdo "
                        + "“" + learning.nextLessonTitle() + "” pode ajudar a interpretar "
                        + "risco e volatilidade antes de aumentar a exposição.",
                evidence, "learning-gap:" + monthKey, since, today));
    }

    private void goalProjection(FinaContext context, List<FinaInsightDraft> drafts,
                                LocalDate today, String monthKey) {
        for (FinaContext.Goal goal : context.goals().items()) {
            if (!"ACTIVE".equals(goal.status()) || goal.targetDate() == null
                    || goal.projectedCompletionDate() == null) {
                continue;
            }
            long delay = ChronoUnit.DAYS.between(goal.targetDate(),
                    goal.projectedCompletionDate());
            if (delay > 30) {
                Map<String, Object> evidence = new LinkedHashMap<>();
                evidence.put("goalId", goal.id());
                evidence.put("targetDate", goal.targetDate());
                evidence.put("projectedCompletionDate", goal.projectedCompletionDate());
                evidence.put("delayDays", delay);
                evidence.put("progressPercent", goal.progressPercent());
                evidence.put("projectionBasis", context.goals().projectionBasis());
                drafts.add(new FinaInsightDraft(
                        "GOAL_OFF_TRACK", "ATTENTION",
                        "Sua meta pede atenção",
                        "No ritmo atual de aportes, a meta “" + goal.title() + "” está "
                                + "projetada para " + goal.projectedCompletionDate()
                                + ", depois do prazo " + goal.targetDate() + ". Vale revisar "
                                + "valor, prazo ou frequência dos aportes.",
                        evidence, "goal-off-track:" + goal.id() + ":" + monthKey,
                        today, today));
                return;
            }
            if (goal.progressPercent() > 0 && delay <= 0) {
                Map<String, Object> evidence = new LinkedHashMap<>();
                evidence.put("goalId", goal.id());
                evidence.put("targetDate", goal.targetDate());
                evidence.put("projectedCompletionDate", goal.projectedCompletionDate());
                evidence.put("progressPercent", goal.progressPercent());
                drafts.add(new FinaInsightDraft(
                        "GOAL_ON_TRACK", "POSITIVE",
                        "Meta no ritmo",
                        "A meta “" + goal.title() + "” está em " + goal.progressPercent()
                                + "% e, no ritmo atual de aportes, a projeção é concluir "
                                + "até " + goal.projectedCompletionDate() + ". Continue "
                                + "acompanhando; a projeção não é uma garantia.",
                        evidence, "goal-on-track:" + goal.id() + ":" + monthKey,
                        today, today));
                return;
            }
        }
    }

    private static LocalDate periodStart(FinaInsightPeriod period, LocalDate today) {
        return switch (period) {
            case DAILY -> today;
            case WEEKLY -> today.minusDays(6);
            case MONTHLY -> today.withDayOfMonth(1);
        };
    }

    private static boolean isToday(Instant instant, LocalDate today) {
        return instant != null
                && LocalDate.ofInstant(instant, ZoneOffset.UTC).equals(today);
    }

    private static String quarter(LocalDate date) {
        int quarter = ((date.getMonthValue() - 1) / 3) + 1;
        return date.getYear() + "-Q" + quarter;
    }

    private static String money(BigDecimal value) {
        return String.format(PT_BR, "R$ %,.2f", value);
    }

    private static String percent(BigDecimal value) {
        return String.format(PT_BR, "%.1f%%", value);
    }

    private static String plural(int value, String singular, String plural) {
        return value + " " + (value == 1 ? singular : plural);
    }
}
