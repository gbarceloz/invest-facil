package com.investfacil.api.notifications;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.investfacil.api.config.AppProperties;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Expo Push Service. Não exige credencial administrativa no backend, mas o app
 * precisa de um projectId EAS válido para obter um ExpoPushToken. O endpoint
 * público do Expo não é usado para dados sensíveis; payloads contêm somente
 * rota e ids internos.
 */
@Component
public class ExpoPushSender implements PushSender {

    private static final String ENDPOINT = "https://exp.host/--/api/v2/push/send";

    private final AppProperties properties;
    private final RestClient client;
    private final ObjectMapper objectMapper;

    public ExpoPushSender(AppProperties properties, RestClient.Builder builder,
                          ObjectMapper objectMapper) {
        this.properties = properties;
        this.client = builder.build();
        this.objectMapper = objectMapper;
    }

    @Override
    public String provider() {
        return "EXPO";
    }

    @Override
    public boolean isConfigured() {
        return properties.getPush().isEnabled() && properties.getPush().isExpoEnabled();
    }

    @Override
    public void send(PushDevice device, PushDelivery delivery) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("to", device.getToken());
        body.put("title", delivery.getTitle());
        body.put("body", delivery.getBody());
        body.put("sound", "default");
        body.put("priority", "high");
        body.put("channelId", "default");
        body.put("data", data(delivery));

        Map<?, ?> response = client.post()
                .uri(ENDPOINT)
                .header("Accept", "application/json")
                .header("Content-Type", "application/json")
                .body(body)
                .retrieve()
                .body(Map.class);
        if (response == null) {
            throw new IllegalStateException("Expo Push sem resposta.");
        }
        Object data = response.get("data");
        if (data instanceof Map<?, ?> result && "error".equals(String.valueOf(result.get("status")))) {
            throw new IllegalStateException("Expo Push recusou a mensagem: "
                    + result.get("message"));
        }
    }

    private Map<String, Object> data(PushDelivery delivery) {
        try {
            return objectMapper.readValue(delivery.getData(),
                    new TypeReference<Map<String, Object>>() { });
        } catch (Exception ex) {
            return Map.of();
        }
    }
}
