package com.investfacil.api.fina;

import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class FinaStyleTest {

    @Test
    void detectsChildlikeRequest() {
        var style = FinaStyle.detect("Agora explique como se eu fosse uma criança",
                context("BASIC"));
        assertEquals(FinaStyle.Level.CHILD, style.level());
        assertTrue(FinaStyle.instruction(style).contains("10 anos"));
    }

    @Test
    void detectsSummaryAndDetailedRequests() {
        assertTrue(FinaStyle.detect("de forma resumida, por favor", context("BASIC"))
                .summary());
        assertEquals(FinaStyle.Level.DETAILED,
                FinaStyle.detect("quero bem detalhado, com exemplo", context("BASIC"))
                        .level());
    }

    @Test
    void detectsCasualTone() {
        assertTrue(FinaStyle.detect("vlw, tu é daora", context("BASIC")).casual());
    }

    @Test
    void usesKnowledgeLevelWhenNoExplicitStyle() {
        assertEquals(FinaStyle.Level.SIMPLE,
                FinaStyle.detect("o que é CDI?", context("ZERO")).level());
        assertEquals(FinaStyle.Level.TECHNICAL,
                FinaStyle.detect("o que é CDI?", context("ADVANCED")).level());
    }

    private FinaContext context(String knowledge) {
        return new FinaContext(UUID.randomUUID(), "Marina",
                new FinaContext.Profile(true, "INVEST", List.of("INVEST"),
                        "CAN_SAVE", knowledge, "ONE_TO_3", "NONE", 30000L, 62,
                        "ORGANIZANDO", "INVESTIR_COM_CRITERIO"),
                new FinaContext.Goals(0, 0, 0, BigDecimal.ZERO, BigDecimal.ZERO, 0,
                        0, BigDecimal.ZERO, 0, null, false, "Sem dados", List.of()),
                new FinaContext.Paper(0, 0, BigDecimal.ZERO, BigDecimal.ZERO,
                        BigDecimal.ZERO, null, BigDecimal.ZERO, 0, 0, 0, 0, 0,
                        null, "Sem dados"),
                new FinaContext.Learning(0, 0, 0, null, null, 0, 0, 0),
                List.of(), Instant.now(), 1);
    }
}
