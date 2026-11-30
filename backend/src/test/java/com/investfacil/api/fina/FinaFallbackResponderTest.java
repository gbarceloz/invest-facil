package com.investfacil.api.fina;

import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertTrue;

class FinaFallbackResponderTest {

    private final FinaFallbackResponder responder = new FinaFallbackResponder();

    @Test
    void answersContributionsWithRealNumbers() {
        FinaContext context = context();
        var response = responder.respond(context, "Como estão meus aportes?");
        assertTrue(response.content().contains("3 aporte"));
        assertTrue(response.content().contains("900,00"));
        assertTrue(!response.content().contains("invent"));
    }

    @Test
    void admitsInsufficientData() {
        FinaContext empty = new FinaContext(UUID.randomUUID(), "Novo",
                new FinaContext.Profile(false, null, List.of(), null, null,
                        null, null, null, null, null, null),
                new FinaContext.Goals(0, 0, 0, BigDecimal.ZERO, BigDecimal.ZERO, 0,
                        0, BigDecimal.ZERO, 0, null, false, "Sem dados", List.of()),
                new FinaContext.Paper(0, 0, BigDecimal.ZERO, BigDecimal.ZERO,
                        BigDecimal.ZERO, null, BigDecimal.ZERO, 0, 0, 0, 0, 0,
                        null, "Sem dados"),
                new FinaContext.Learning(0, 0, 0, null, null, 0, 0, 0),
                List.of());
        var response = responder.respond(empty, "Como estão meus aportes?");
        assertTrue(response.content().contains("Não encontrei aportes"));
    }

    @Test
    void explainsVolatilityWithoutPromise() {
        var response = responder.respond(context(), "O que é volatilidade?");
        assertTrue(response.content().contains("variações de preço"), response.content());
        assertTrue(!response.content().toLowerCase().contains("garantido"), response.content());
    }

    private FinaContext context() {
        return new FinaContext(UUID.randomUUID(), "Marina",
                new FinaContext.Profile(true, "INVEST", List.of("INVEST"),
                        "CAN_SAVE", "BASIC", "ONE_TO_3", "NONE", 30000L, 62,
                        "ORGANIZANDO", "INVESTIR_COM_CRITERIO"),
                new FinaContext.Goals(1, 1, 0, new BigDecimal("5000"),
                        new BigDecimal("1200"), 24, 3, new BigDecimal("900"), 3,
                        Instant.now().minusSeconds(86400 * 20), true,
                        "Média de aportes", List.of()),
                new FinaContext.Paper(1, 2, new BigDecimal("500"), new BigDecimal("1000"),
                        new BigDecimal("1500"), "PETR4", new BigDecimal("72.0"),
                        6, 4, 2, 3, 1, Instant.now().minusSeconds(86400),
                        "Valores ao custo"),
                new FinaContext.Learning(10, 1, 10, "Risco e volatilidade",
                        "risco-e-volatilidade", 0, 1, 0),
                List.of());
    }
}
