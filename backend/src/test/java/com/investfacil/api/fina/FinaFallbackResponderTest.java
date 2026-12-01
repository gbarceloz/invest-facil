package com.investfacil.api.fina;

import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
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

    @Test
    void answersPerformanceWithARealSummary() {
        var response = responder.respond(context(), "Como está meu desempenho?");
        assertEquals("EVOLUTION", response.intent());
        assertTrue(response.content().contains("Seu desempenho"), response.content());
        assertTrue(response.content().contains("3 aportes"), response.content());
        assertTrue(response.content().contains("O ponto mais forte"), response.content());
    }

    @Test
    void recognizesPerformanceEvenWhenPlatformIsMentioned() {
        var response = responder.respond(context(),
                "Como está meu desempenho na plataforma?");
        assertEquals("EVOLUTION", response.intent());
        assertTrue(response.content().contains("desempenho"), response.content());
    }

    @Test
    void adaptsCdiExplanationToChildlikeStyle() {
        var response = responder.respond(context(),
                "Me explique CDI como se eu fosse uma criança");
        assertEquals("FIXED_INCOME", response.intent());
        assertTrue(response.content().contains("empresta R$ 100"), response.content());
        assertTrue(response.content().contains("régua"), response.content());
    }

    @Test
    void explicitConceptWinsOverStyleFollowUp() {
        FinaMessage previous = new FinaMessage();
        previous.setRole("ASSISTANT");
        previous.setContent("Oi! Tudo bem?");
        previous.setMetadata(Map.of("intent", "GREETING"));

        var response = responder.respond(context(),
                "Me explica CDI como se eu fosse uma criança", List.of(previous));
        assertEquals("FIXED_INCOME", response.intent());
        assertTrue(response.content().contains("empresta R$ 100"), response.content());
    }

    @Test
    void appliesStyleToPreviousConceptOnFollowUp() {
        FinaMessage previous = new FinaMessage();
        previous.setRole("ASSISTANT");
        previous.setContent("O CDI é uma taxa de referência da renda fixa.");
        previous.setMetadata(Map.of("intent", "FIXED_INCOME"));

        var response = responder.respond(context(),
                "agora explique como se eu fosse uma criança", List.of(previous));
        assertEquals("FIXED_INCOME", response.intent());
        assertTrue(response.content().contains("empresta R$ 100"), response.content());
    }

    @Test
    void deflectsTechnicalQuestionsAboutItself() {
        var response = responder.respond(context(),
                "Como você foi criada? Usou API do ChatGPT ou Gemini?");
        assertEquals("META", response.intent());
        assertTrue(response.content().toLowerCase().contains("vou entrar em detalhes"),
                response.content());
        assertTrue(!response.content().contains("Gemini"), response.content());
    }

    @Test
    void handlesInternetSlangWithHumor() {
        var response = responder.respond(context(), "quero falar de six seven");
        assertEquals("BANTER", response.intent());
        assertTrue(response.content().contains("gíria"), response.content());
    }

    @Test
    void handlesResenhaBanter() {
        var response = responder.respond(context(), "e a resenha?");
        assertEquals("BANTER", response.intent());
        assertTrue(response.content().contains("resenha"), response.content());
    }

    @Test
    void handlesOtherThingsWithBoundaries() {
        var response = responder.respond(context(),
                "Quero falar com você sobre outras coisas, não sobre finanças");
        assertEquals("BANTER", response.intent());
        assertTrue(response.content().contains("não sou um amigo de conversa longa"),
                response.content());
    }

    @Test
    void recognizesPlayfulRepeatedGreeting() {
        var response = responder.respond(context(), "oioioioi");
        assertEquals("GREETING", response.intent());
        assertTrue(response.content().contains("tanto de"), response.content());
    }

    @Test
    void answersCasualRapportNaturally() {
        var response = responder.respond(context(), "tu é daora, vlw");
        assertEquals("RAPPORT", response.intent());
        assertTrue(response.content().contains("tamo junto"), response.content());
    }

    @Test
    void followUpAfterGreetingDoesNotRepeatTheGreeting() {
        FinaMessage greeting = new FinaMessage();
        greeting.setRole("ASSISTANT");
        greeting.setContent("Oi, Marina! Tudo bem? Ainda estou começando a conhecer sua jornada.");
        greeting.setMetadata(Map.of("intent", "GREETING"));

        var response = responder.respond(context(), "e agora?", List.of(greeting));
        assertEquals("GREETING_FOLLOWUP", response.intent());
        assertTrue(!response.content().contains("Ainda estou começando"),
                response.content());
        assertTrue(response.content().contains("jornada"), response.content());
    }

    @Test
    void usesPlatformKnowledgeWhenTheThemeExists() {
        var hit = new FinaKnowledgeService.KnowledgeHit(
                "AULA", "O que é blockchain", "o-que-e-blockchain",
                "/app/aprender/aula/o-que-e-blockchain",
                "Blockchain é um registro distribuído que organiza informações em blocos.",
                42, List.of("blockchain"));
        var response = responder.respond(context(), "O que é blockchain?",
                List.of(), List.of(hit));
        assertEquals("KNOWLEDGE", response.intent());
        assertTrue(response.content().contains("registro distribuído"), response.content());
        assertTrue(response.content().contains("aula"), response.content());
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
