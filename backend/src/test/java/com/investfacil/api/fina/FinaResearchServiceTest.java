package com.investfacil.api.fina;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.investfacil.api.config.AppProperties;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class FinaResearchServiceTest {

    @Test
    void formatsExternalSourcesForThePrompt() {
        AppProperties properties = new AppProperties();
        properties.getFina().setExternalResearchEnabled(true);
        FinaResearchService service = new FinaResearchService(properties,
                new ObjectMapper());

        var fact = new FinaResearchService.ExternalFact(
                "Banco Central do Brasil", "Selic meta",
                "https://www.bcb.gov.br/estatisticas/txjuros",
                "Selic meta: 13,75% ao ano (09/12/2026).",
                "09/12/2026", "MACRO");
        String context = service.promptContext(List.of(fact));

        assertTrue(context.contains("FONTES EXTERNAS CONFIÁVEIS"));
        assertTrue(context.contains("Banco Central"));
        assertTrue(context.contains("13,75%"));
    }

    @Test
    void knowsWhenCurrentDataIsNeeded() {
        AppProperties properties = new AppProperties();
        properties.getFina().setExternalResearchEnabled(true);
        FinaResearchService service = new FinaResearchService(properties,
                new ObjectMapper());

        assertTrue(service.needsCurrentData("Qual a Selic hoje?"));
        assertTrue(service.needsCurrentData("Como está a inflação atual?"));
        assertFalse(service.needsCurrentData("O que é blockchain?"));
        assertTrue(service.research("oi").isEmpty());
    }
}
