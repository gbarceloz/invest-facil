package com.investfacil.api.fina;

import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertTrue;

class FinaAnalysisServiceTest {

    private final FinaAnalysisService analysis = new FinaAnalysisService();

    @Test
    void generatesInsightsOnlyFromSupportedPatterns() {
        UUID goalId = UUID.randomUUID();
        FinaContext context = new FinaContext(UUID.randomUUID(), "Marina",
                new FinaContext.Profile(true, "INVEST", List.of("INVEST"),
                        "CAN_SAVE", "BASIC", "ONE_TO_3", "NONE", 30000L, 62,
                        "ORGANIZANDO", "INVESTIR_COM_CRITERIO"),
                new FinaContext.Goals(1, 1, 0, new BigDecimal("5000"),
                        new BigDecimal("1200"), 24, 3, new BigDecimal("900"), 3,
                        Instant.now().minusSeconds(86400 * 20), true,
                        "Média de aportes", List.of(new FinaContext.Goal(goalId,
                        "Reserva", "EMERGENCY", new BigDecimal("5000"),
                        new BigDecimal("1200"), 24, "ACTIVE",
                        LocalDate.now().plusMonths(6), LocalDate.now().plusMonths(10)))),
                new FinaContext.Paper(1, 2, new BigDecimal("500"), new BigDecimal("1000"),
                        new BigDecimal("1500"), "PETR4", new BigDecimal("72.0"),
                        6, 4, 2, 3, 1, Instant.now().minusSeconds(86400),
                        "Valores ao custo"),
                new FinaContext.Learning(10, 1, 10, "Risco e volatilidade",
                        "risco-e-volatilidade", 0, 1, 0),
                List.of());

        List<String> kinds = analysis.analyze(context).stream()
                .map(FinaInsightDraft::kind).toList();
        assertTrue(kinds.contains("CONTRIBUTION_CONSISTENCY"));
        assertTrue(kinds.contains("PAPER_CONCENTRATION"));
        assertTrue(kinds.contains("BUY_AFTER_RISE"));
        assertTrue(kinds.contains("LEARNING_GAP"));
        assertTrue(kinds.contains("GOAL_OFF_TRACK"));
    }

    @Test
    void generatesAutonomousPeriodSummariesFromJoinDate() {
        UUID goalId = UUID.randomUUID();
        FinaContext context = new FinaContext(UUID.randomUUID(), "Marina",
                new FinaContext.Profile(true, "INVEST", List.of("INVEST"),
                        "CAN_SAVE", "BASIC", "ONE_TO_3", "NONE", 30000L, 62,
                        "ORGANIZANDO", "INVESTIR_COM_CRITERIO"),
                new FinaContext.Goals(1, 1, 0, new BigDecimal("5000"),
                        new BigDecimal("1200"), 24, 4, new BigDecimal("900"), 3,
                        Instant.now(), true, "Média de aportes",
                        List.of(new FinaContext.Goal(goalId, "Reserva", "EMERGENCY",
                                new BigDecimal("5000"), new BigDecimal("1200"), 24,
                                "ACTIVE", LocalDate.now().plusMonths(6),
                                LocalDate.now().plusMonths(10))),
                        4, new BigDecimal("900"), 3),
                new FinaContext.Paper(1, 2, new BigDecimal("500"), new BigDecimal("1000"),
                        new BigDecimal("1500"), "PETR4", new BigDecimal("72.0"),
                        6, 4, 2, 3, 1, Instant.now(), "Valores ao custo",
                        10, 7, 3),
                new FinaContext.Learning(10, 1, 10, "Risco e volatilidade",
                        "risco-e-volatilidade", 0, 1, 0),
                List.of(), Instant.now().minus(40, java.time.temporal.ChronoUnit.DAYS), 40);

        List<String> monthly = analysis.analyze(context, FinaInsightPeriod.MONTHLY)
                .stream().map(FinaInsightDraft::kind).toList();
        assertTrue(monthly.contains("MONTHLY_SUMMARY"), monthly.toString());
        String body = analysis.analyze(context, FinaInsightPeriod.MONTHLY).stream()
                .filter(draft -> draft.kind().equals("MONTHLY_SUMMARY"))
                .findFirst().orElseThrow().body();
        assertTrue(body.contains("há 40 dias"), body);
        assertTrue(body.contains("4 aporte"), body);

        List<String> daily = analysis.analyze(context, FinaInsightPeriod.DAILY)
                .stream().map(FinaInsightDraft::kind).toList();
        assertTrue(daily.contains("DAILY_SUMMARY"), daily.toString());
    }

    @Test
    void doesNotGenerateDailySummaryWithoutActivityToday() {
        UUID goalId = UUID.randomUUID();
        Instant tenDaysAgo = Instant.now().minus(10, java.time.temporal.ChronoUnit.DAYS);
        FinaContext context = new FinaContext(UUID.randomUUID(), "Marina",
                new FinaContext.Profile(true, "INVEST", List.of("INVEST"),
                        "CAN_SAVE", "BASIC", "ONE_TO_3", "NONE", 30000L, 62,
                        "ORGANIZANDO", "INVESTIR_COM_CRITERIO"),
                new FinaContext.Goals(1, 1, 0, new BigDecimal("5000"),
                        new BigDecimal("1200"), 24, 0, BigDecimal.ZERO, 0,
                        tenDaysAgo, false, "Sem projeção",
                        List.of(new FinaContext.Goal(goalId, "Reserva", "EMERGENCY",
                                new BigDecimal("5000"), new BigDecimal("1200"), 24,
                                "ACTIVE", null, null)),
                        3, new BigDecimal("900"), 3),
                new FinaContext.Paper(1, 1, new BigDecimal("500"), new BigDecimal("1000"),
                        new BigDecimal("1500"), "PETR4", new BigDecimal("100.0"),
                        0, 0, 0, 0, 0, tenDaysAgo, "Valores ao custo",
                        3, 2, 1),
                new FinaContext.Learning(10, 1, 10, "Risco e volatilidade",
                        "risco-e-volatilidade", 0, 1, 0),
                List.of(), Instant.now().minus(40, java.time.temporal.ChronoUnit.DAYS), 40);

        List<String> daily = analysis.analyze(context, FinaInsightPeriod.DAILY)
                .stream().map(FinaInsightDraft::kind).toList();
        assertTrue(!daily.contains("DAILY_SUMMARY"), daily.toString());
    }

    @Test
    void doesNotInventWhenThereIsNoData() {
        FinaContext context = new FinaContext(UUID.randomUUID(), "Novo",
                new FinaContext.Profile(false, null, List.of(), null, null,
                        null, null, null, null, null, null),
                new FinaContext.Goals(0, 0, 0, BigDecimal.ZERO, BigDecimal.ZERO, 0,
                        0, BigDecimal.ZERO, 0, null, false, "Sem dados", List.of()),
                new FinaContext.Paper(0, 0, BigDecimal.ZERO, BigDecimal.ZERO,
                        BigDecimal.ZERO, null, BigDecimal.ZERO, 0, 0, 0, 0, 0,
                        null, "Sem dados"),
                new FinaContext.Learning(0, 0, 0, null, null, 0, 0, 0),
                List.of());

        assertTrue(analysis.analyze(context).isEmpty());
    }
}
