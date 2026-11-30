package com.investfacil.api.fina;

import com.investfacil.api.config.AppProperties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/**
 * Cliente OpenAI-compatible. A chave fica somente no backend. Sem chave, o
 * serviço de chat usa o respondedor determinístico; a aplicação continua
 * funcional e nenhuma credencial é exposta.
 */
@Component
public class OpenAiCompatibleFinaClient implements FinaLlmClient {

    private static final Logger log = LoggerFactory.getLogger(OpenAiCompatibleFinaClient.class);

    private final AppProperties properties;
    private final RestClient client;

    public OpenAiCompatibleFinaClient(AppProperties properties) {
        this.properties = properties;
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(4000);
        factory.setReadTimeout(Math.max(5000, properties.getFina().getRequestTimeoutMs()));
        this.client = RestClient.builder()
                .requestFactory(factory)
                .defaultHeader("Accept", "application/json")
                .defaultHeader("User-Agent", "InvestFacil-Fina/1.0")
                .build();
    }

    @Override
    public boolean configured() {
        return properties.getFina().isEnabled()
                && properties.getFina().getApiKey() != null
                && !properties.getFina().getApiKey().isBlank();
    }

    @Override
    public Optional<String> complete(String systemPrompt,
                                     List<Map<String, String>> messages) {
        if (!configured()) return Optional.empty();
        List<Map<String, String>> payloadMessages = new ArrayList<>();
        payloadMessages.add(Map.of("role", "system", "content", systemPrompt));
        payloadMessages.addAll(messages);
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("model", properties.getFina().getModel());
        body.put("messages", payloadMessages);
        body.put("temperature", properties.getFina().getTemperature());
        body.put("max_tokens", properties.getFina().getMaxTokens());
        try {
            @SuppressWarnings("unchecked")
            Map<String, Object> response = client.post()
                    .uri(endpoint())
                    .header("Authorization", "Bearer " + properties.getFina().getApiKey())
                    .body(body)
                    .retrieve()
                    .body(Map.class);
            return extract(response);
        } catch (RuntimeException ex) {
            log.warn("Fina LLM indisponível: {}", ex.getClass().getSimpleName());
            return Optional.empty();
        }
    }

    private String endpoint() {
        String base = properties.getFina().getBaseUrl();
        if (base == null || base.isBlank()) base = "https://api.openai.com/v1";
        return base.endsWith("/") ? base + "chat/completions" : base + "/chat/completions";
    }

    @SuppressWarnings("unchecked")
    private Optional<String> extract(Map<String, Object> response) {
        if (response == null) return Optional.empty();
        Object choices = response.get("choices");
        if (!(choices instanceof List<?> list) || list.isEmpty()) return Optional.empty();
        Object first = list.get(0);
        if (!(first instanceof Map<?, ?> choice)) return Optional.empty();
        Object message = choice.get("message");
        if (!(message instanceof Map<?, ?> msg)) return Optional.empty();
        Object content = msg.get("content");
        if (content == null) return Optional.empty();
        String text = content.toString().trim();
        return text.isEmpty() ? Optional.empty() : Optional.of(text);
    }
}
