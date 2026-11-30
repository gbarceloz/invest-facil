package com.investfacil.api.fina;

import com.investfacil.api.config.AppProperties;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Map;
import java.util.Optional;

/**
 * Escolhe o provedor de linguagem disponível:
 *
 * <ol>
 *   <li>endpoint OpenAI-compatible com chave própria (preferido);</li>
 *   <li>provedor público sem chave, quando habilitado e sem chave própria;</li>
 *   <li>nenhum — o chat usa o fallback determinístico.</li>
 * </ol>
 */
@Component
public class FinaLlmRouter implements FinaLlmClient {

    private final OpenAiCompatibleFinaClient keyed;
    private final PollinationsFinaClient free;
    private final AppProperties properties;

    public FinaLlmRouter(OpenAiCompatibleFinaClient keyed,
                         PollinationsFinaClient free,
                         AppProperties properties) {
        this.keyed = keyed;
        this.free = free;
        this.properties = properties;
    }

    @Override
    public boolean configured() {
        return keyed.configured() || free.configured();
    }

    @Override
    public Optional<String> complete(String systemPrompt,
                                     List<Map<String, String>> messages) {
        if (keyed.configured()) {
            Optional<String> result = keyed.complete(systemPrompt, messages);
            if (result.isPresent()) return result;
        }
        if (free.configured()) {
            return free.complete(systemPrompt, messages);
        }
        return Optional.empty();
    }

    public boolean usingFreeProvider() {
        return !keyed.configured() && free.configured();
    }

    public String modelName() {
        if (keyed.configured()) return properties.getFina().getModel();
        if (free.configured()) return properties.getFina().getFreeLlmModel();
        return "rule-based";
    }
}
