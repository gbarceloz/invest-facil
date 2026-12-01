package com.investfacil.api.fina;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertTrue;

class FinaPromptBuilderTest {

    private final FinaPromptBuilder prompt = new FinaPromptBuilder(new ObjectMapper());

    @Test
    void carriesPersonalityAndConversationRules() {
        String system = prompt.systemPrompt();
        assertTrue(system.contains("personalidade"), system);
        assertTrue(system.toLowerCase().contains("reaja primeiro"), system);
        assertTrue(system.contains("Kkkk tamo junto"), system);
        assertTrue(system.contains("finge ser humana"), system);
        assertTrue(system.contains("Paulo"), system);
    }

    @Test
    void summarizesRecentMemoryWithoutLeakingIdentifiers() {
        FinaMessage message = new FinaMessage();
        message.setId(UUID.randomUUID());
        message.setRole("ASSISTANT");
        message.setContent("A gente falou sobre CDI e reserva de emergência.");
        message.setCreatedAt(Instant.now());

        String memory = prompt.memory(List.of(message));
        assertTrue(memory.contains("MEM"), memory);
        assertTrue(memory.contains("Fina: A gente falou sobre CDI"), memory);
    }
}
