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
 */
@Service
public class FinaAnalysisService {

    private static final BigDecimal HUNDRED = BigDecimal.valueOf(100);
    private static final Locale PT_BR = Locale.forLanguageTag("pt-BR");

    public List<FinaInsightDraft> analyze(FinaContext context) {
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

        return drafts.stream().limit(8).toList();
    }

    private void contributionConsistency(FinaContext context, List<FinaInsightDraft> drafts,
                                         LocalDate since, LocalDate today, String quarterKey) {
        FinaContext.Goals goals = context.goals();
        if (goals.contributions90d() < 3 || goals.contributionMonths90d() < 2) return;
        Map<String, Object> evidence = new LinkedHashMap<>();
        evidence.put("contributions", goals.contributions90d());
        evidence.put("monthsWithContributions", goals.contributionMonths90d());
        evidence.put("totalContributed", goals.contributed90d());
        evidence.put("windowDays", 90);
        drafts.add(new FinaInsightDraft(
                "CONTRIBUTION_CONSISTENCY", "POSITIVE",
                "Sua constância nos aportes",
                "Nos últimos 90 dias você registrou " + goals.contributions90d()
                        + " aportes em " + goals.contributionMonths90d()
                        + " meses, somando " + money(goals.contributed90d())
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
        if (paper.orders90d() < 3 || learning.completedLessons() > 2
                || learning.nextLessonTitle() == null) {
            return;
        }
        Map<String, Object> evidence = new LinkedHashMap<>();
        evidence.put("orders90d", paper.orders90d());
        evidence.put("completedLessons", learning.completedLessons());
        evidence.put("nextLesson", learning.nextLessonTitle());
        evidence.put("nextLessonSlug", learning.nextLessonSlug());
        drafts.add(new FinaInsightDraft(
                "LEARNING_GAP", "INFO",
                "Praticando antes da base",
                "Você já registrou " + paper.orders90d() + " operações na simulação e "
                        + "concluiu " + learning.completedLessons() + " aulas. O conteúdo "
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
}
