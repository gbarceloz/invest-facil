package com.investfacil.api.fina;

import com.investfacil.api.config.AppProperties;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class FinaLlmRouterTest {

    @Test
    void prefersKeyedProviderWhenConfigured() {
        OpenAiCompatibleFinaClient keyed = mock(OpenAiCompatibleFinaClient.class);
        PollinationsFinaClient free = mock(PollinationsFinaClient.class);
        AppProperties properties = new AppProperties();
        properties.getFina().setModel("gpt-keyed");
        properties.getFina().setFreeLlmModel("openai");

        when(keyed.configured()).thenReturn(true);
        when(keyed.complete(anyString(), anyList())).thenReturn(Optional.of("keyed"));

        FinaLlmRouter router = new FinaLlmRouter(keyed, free, properties);
        var result = router.complete("system", List.of(Map.of("role", "user",
                "content", "oi")));

        assertTrue(result.isPresent());
        assertEquals("keyed", result.get());
        assertEquals("gpt-keyed", router.modelName());
        assertTrue(!router.usingFreeProvider());
    }

    @Test
    void fallsBackToFreeProviderWithoutKey() {
        OpenAiCompatibleFinaClient keyed = mock(OpenAiCompatibleFinaClient.class);
        PollinationsFinaClient free = mock(PollinationsFinaClient.class);
        AppProperties properties = new AppProperties();
        properties.getFina().setFreeLlmModel("openai");

        when(keyed.configured()).thenReturn(false);
        when(free.configured()).thenReturn(true);
        when(free.complete(anyString(), anyList())).thenReturn(Optional.of("free"));

        FinaLlmRouter router = new FinaLlmRouter(keyed, free, properties);
        var result = router.complete("system", List.of(Map.of("role", "user",
                "content", "oi")));

        assertTrue(result.isPresent());
        assertEquals("free", result.get());
        assertTrue(router.usingFreeProvider());
        assertEquals("openai", router.modelName());
    }
}
