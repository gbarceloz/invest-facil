package com.investfacil.api;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.http.MediaType;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import java.security.SecureRandom;
import java.util.Base64;
import java.util.UUID;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Testcontainers(disabledWithoutDocker = true)
class NotificationFlowIntegrationTest {

    private static final String JWT_SECRET;

    static {
        byte[] secret = new byte[48];
        new SecureRandom().nextBytes(secret);
        JWT_SECRET = Base64.getEncoder().encodeToString(secret);
    }

    @Container
    @ServiceConnection
    static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:17-alpine");

    @DynamicPropertySource
    static void properties(DynamicPropertyRegistry registry) {
        registry.add("app.jwt.secret", () -> JWT_SECRET);
        registry.add("app.auth.expose-dev-tokens", () -> "true");
        registry.add("app.auth.cookie-secure", () -> "false");
        registry.add("app.rate-limit.enabled", () -> "false");
        registry.add("app.seed.content", () -> "false");
        registry.add("app.market.enabled", () -> "false");
        registry.add("app.push.enabled", () -> "false");
    }

    @Autowired
    MockMvc mvc;

    @Autowired
    ObjectMapper mapper;

    @Test
    void shouldRegisterDeviceAndManagePreferencesWithoutLeakingToken() throws Exception {
        String email = "push-" + UUID.randomUUID() + "@example.com";
        MvcResult register = mvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Aluno Push","email":"%s","password":"Teste@123"}
                                """.formatted(email)))
                .andExpect(status().isCreated())
                .andReturn();
        String verifyToken = json(register).get("devVerificationToken").asText();
        mvc.perform(post("/api/v1/auth/verify-email")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"token\":\"" + verifyToken + "\"}"))
                .andExpect(status().isOk());

        MvcResult login = mvc.perform(post("/api/v1/auth/mobile/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\",\"password\":\"Teste@123\"}"))
                .andExpect(status().isOk())
                .andReturn();
        String access = json(login).get("accessToken").asText();

        MvcResult device = mvc.perform(post("/api/v1/notifications/devices")
                        .header("Authorization", "Bearer " + access)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"token":"fcm-token-UUID-123","provider":"FCM",
                                 "platform":"ANDROID","deviceId":"emulator-test",
                                 "appVersion":"0.4.0","locale":"pt-BR"}
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNotEmpty())
                .andExpect(jsonPath("$.provider").value("FCM"))
                .andExpect(jsonPath("$.token").doesNotExist())
                .andReturn();
        String deviceId = json(device).get("id").asText();

        mvc.perform(get("/api/v1/notifications/preferences")
                        .header("Authorization", "Bearer " + access))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.achievements").value(true))
                .andExpect(jsonPath("$.levelUp").value(true))
                .andExpect(jsonPath("$.lessonReminders").value(false))
                .andExpect(jsonPath("$.pushConfigured").value(false));

        mvc.perform(put("/api/v1/notifications/preferences")
                        .header("Authorization", "Bearer " + access)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"lessonReminders":true,"reminderHour":7,
                                 "timezone":"America/Sao_Paulo"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.lessonReminders").value(true))
                .andExpect(jsonPath("$.reminderHour").value(7));

        mvc.perform(post("/api/v1/notifications/test")
                        .header("Authorization", "Bearer " + access))
                .andExpect(status().isServiceUnavailable())
                .andExpect(jsonPath("$.code").value("SERVICE_UNAVAILABLE"));

        mvc.perform(delete("/api/v1/notifications/devices/" + deviceId)
                        .header("Authorization", "Bearer " + access))
                .andExpect(status().isNoContent());

        mvc.perform(post("/api/v1/notifications/test")
                        .header("Authorization", "Bearer " + access))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("NO_PUSH_DEVICE"));
    }

    private JsonNode json(MvcResult result) throws Exception {
        return mapper.readTree(result.getResponse().getContentAsByteArray());
    }
}
