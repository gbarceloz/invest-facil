package com.investfacil.api.notifications;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.google.auth.oauth2.GoogleCredentials;
import com.investfacil.api.config.AppProperties;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.util.UriComponentsBuilder;

import java.io.ByteArrayInputStream;
import java.nio.charset.StandardCharsets;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * FCM HTTP v1 com service account fornecida exclusivamente por ambiente.
 * Nenhuma chave Firebase é incluída no APK/AAB ou no repositório.
 */
@Component
public class FcmPushSender implements PushSender {

    private static final String SCOPE =
            "https://www.googleapis.com/auth/firebase.messaging";

    private final AppProperties properties;
    private final RestClient client;
    private final ObjectMapper objectMapper;
    private volatile GoogleCredentials credentials;

    public FcmPushSender(AppProperties properties, RestClient.Builder builder,
                         ObjectMapper objectMapper) {
        this.properties = properties;
        this.client = builder.build();
        this.objectMapper = objectMapper;
    }

    @Override
    public String provider() {
        return "FCM";
    }

    @Override
    public boolean isConfigured() {
        return properties.getPush().isEnabled()
                && !properties.getPush().getFcmProjectId().isBlank()
                && !properties.getPush().getFcmServiceAccountJson().isBlank();
    }

    @Override
    public void send(PushDevice device, PushDelivery delivery) {
        if (!isConfigured()) {
            throw new IllegalStateException("FCM não configurado.");
        }
        try {
            String accessToken = accessToken();
            Map<String, Object> message = new LinkedHashMap<>();
            message.put("token", device.getToken());
            message.put("notification", Map.of(
                    "title", delivery.getTitle(),
                    "body", delivery.getBody()));
            message.put("data", data(delivery));
            message.put("android", Map.of(
                    "priority", "HIGH",
                    "notification", Map.of(
                            "channel_id", "default",
                            "sound", "default")));

            String uri = UriComponentsBuilder
                    .fromUriString("https://fcm.googleapis.com/v1/projects")
                    .pathSegment(properties.getPush().getFcmProjectId(), "messages:send")
                    .build()
                    .toUriString();

            client.post()
                    .uri(uri)
                    .header("Authorization", "Bearer " + accessToken)
                    .header("Content-Type", "application/json")
                    .body(Map.of("message", message))
                    .retrieve()
                    .toBodilessEntity();
        } catch (Exception ex) {
            throw new IllegalStateException("FCM recusou a mensagem.", ex);
        }
    }

    private String accessToken() throws Exception {
        GoogleCredentials current = credentials;
        if (current == null) {
            synchronized (this) {
                current = credentials;
                if (current == null) {
                    current = GoogleCredentials.fromStream(new ByteArrayInputStream(
                                    properties.getPush().getFcmServiceAccountJson()
                                            .getBytes(StandardCharsets.UTF_8)))
                            .createScoped(SCOPE);
                    credentials = current;
                }
            }
        }
        current.refreshIfExpired();
        if (current.getAccessToken() == null) {
            throw new IllegalStateException("Service account sem access token.");
        }
        return current.getAccessToken().getTokenValue();
    }

    private Map<String, String> data(PushDelivery delivery) {
        try {
            Map<String, Object> raw = objectMapper.readValue(delivery.getData(),
                    new TypeReference<Map<String, Object>>() { });
            Map<String, String> strings = new LinkedHashMap<>();
            raw.forEach((key, value) -> strings.put(key, String.valueOf(value)));
            return strings;
        } catch (Exception ex) {
            return Map.of();
        }
    }
}
