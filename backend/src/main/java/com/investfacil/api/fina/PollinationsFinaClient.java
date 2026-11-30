package com.investfacil.api.fina;

import com.investfacil.api.config.AppProperties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpStatusCodeException;
import org.springframework.web.client.RestClient;

import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/**
 * Provedor público OpenAI-compatible usado somente quando não há chave própria
 * configurada. O contexto enviado é anonimizado pelo chamador; nenhum e-mail,
 * token ou dado identificável é incluído.
 *
 * <p>É um recurso de conveniência para conversa generativa. Se o provedor
 * estiver indisponível, o chat cai no respondedor determinístico.</p>
 */
@Component
public class PollinationsFinaClient implements FinaLlmClient {

    private static final Logger log = LoggerFactory.getLogger(PollinationsFinaClient.class);

    private final AppProperties properties;
    private final RestClient client;
    private volatile Instant blockedUntil = Instant.EPOCH;

    public PollinationsFinaClient(AppProperties properties) {
        this.properties = properties;
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(4000);
        factory.setReadTimeout(Math.max(5000, properties.getFina().getFreeLlmTimeoutMs()));
        this.client = RestClient.builder()
                .requestFactory(factory)
                .defaultHeader("Accept", "application/json")
                .defaultHeader("User-Agent", "InvestFacil-Fina/1.0")
                .build();
    }

    @Override
    public boolean configured() {
        return properties.getFina().isEnabled()
                && properties.getFina().isFreeLlmEnabled()
                && properties.getFina().getFreeLlmBaseUrl() != null
                && !properties.getFina().getFreeLlmBaseUrl().isBlank()
                && blockedUntil.isBefore(Instant.now());
    }

    @Override
    public Optional<String> complete(String systemPrompt,
                                     List<Map<String, String>> messages) {
        if (!configured()) return Optional.empty();
        List<Map<String, String>> payloadMessages = new ArrayList<>();
        payloadMessages.add(Map.of("role", "system", "content", systemPrompt));
        payloadMessages.addAll(messages);
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("model", properties.getFina().getFreeLlmModel());
        body.put("messages", payloadMessages);
        body.put("temperature", properties.getFina().getTemperature());
        body.put("max_tokens", properties.getFina().getMaxTokens());
        try {
            RestClient.RequestBodySpec request = client.post().uri(endpoint());
            String apiKey = properties.getFina().getFreeLlmApiKey();
            if (apiKey != null && !apiKey.isBlank()) {
                request.header("Authorization", "Bearer " + apiKey);
            }
            @SuppressWarnings("unchecked")
            Map<String, Object> response = request.body(body)
                    .retrieve()
                    .body(Map.class);
            return extract(response);
        } catch (HttpStatusCodeException ex) {
            int status = ex.getStatusCode().value();
            if (status == 402 || status == 429) {
                blockedUntil = Instant.now().plusSeconds(60);
                log.warn("Fina free LLM limitada ({}); usando fallback por 60s", status);
            } else {
                log.warn("Fina free LLM HTTP {}", status);
            }
            return Optional.empty();
        } catch (RuntimeException ex) {
            log.warn("Fina free LLM indisponível: {}", ex.getClass().getSimpleName());
            return Optional.empty();
        }
    }

    private String endpoint() {
        String base = properties.getFina().getFreeLlmBaseUrl();
        return base.endsWith("/") ? base.substring(0, base.length() - 1) : base;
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
