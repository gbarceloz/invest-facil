package com.investfacil.api;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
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

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Testcontainers(disabledWithoutDocker = true)
class AccountDeletionIntegrationTest {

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

    @Autowired
    JdbcTemplate jdbc;

    @Test
    void shouldAnonymizeAccountRevokeSessionsAndRejectLogin() throws Exception {
        String email = "delete-" + UUID.randomUUID() + "@example.com";
        MvcResult register = mvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Aluno Exclusão","email":"%s","password":"Teste@123"}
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
        UUID userId = UUID.fromString(json(login).get("user").get("id").asText());

        mvc.perform(put("/api/v1/onboarding/me")
                        .header("Authorization", "Bearer " + access)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Aluno Exclusão","answers":{
                                  "goal":"INVEST","goals":["INVEST"],
                                  "financialSituation":"CAN_SAVE","financialSituations":["CAN_SAVE"],
                                  "incomeCents":500000,"savingsCapacityCents":50000,
                                  "essentialExpensesCents":300000,
                                  "emergencyReserve":"NONE","highInterestDebt":"NONE",
                                  "learningPreference":"VIDEOS","knowledgeLevel":"BASIC",
                                  "spendingTriggers":["NONE"],"studyDays":["MON"],"studyTime":"19:00"}}
                                """))
                .andExpect(status().isOk());

        mvc.perform(delete("/api/v1/users/me")
                        .header("Authorization", "Bearer " + access)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"password\":\"Teste@123\",\"confirmation\":\"ERRADO\"}"))
                .andExpect(status().isBadRequest());

        mvc.perform(delete("/api/v1/users/me")
                        .header("Authorization", "Bearer " + access)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"password\":\"senha-errada\",\"confirmation\":\"EXCLUIR\"}"))
                .andExpect(status().isUnauthorized());

        mvc.perform(delete("/api/v1/users/me")
                        .header("Authorization", "Bearer " + access)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"password\":\"Teste@123\",\"confirmation\":\"EXCLUIR\"}"))
                .andExpect(status().isNoContent());

        // Access token antigo não autentica mais (conta anonimizada).
        mvc.perform(get("/api/v1/users/me")
                        .header("Authorization", "Bearer " + access))
                .andExpect(status().isUnauthorized());

        // E-mail original não encontra mais a conta.
        // SEC-001-01: login sem conta => 401 genérico (sem enumeração), não 404/423.
        mvc.perform(post("/api/v1/auth/mobile/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\",\"password\":\"Teste@123\"}"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("UNAUTHORIZED"));

        String storedEmail = jdbc.queryForObject(
                "select email from investfacil.users where id = ?", String.class, userId);
        String name = jdbc.queryForObject(
                "select name from investfacil.users where id = ?", String.class, userId);
        assertNotEquals(email, storedEmail);
        assertTrue(storedEmail.startsWith("deleted+"));
        assertEquals("Conta removida", name);
        assertEquals(1, jdbc.queryForObject(
                "select count(*) from investfacil.users where id = ? and deleted_at is not null",
                Integer.class, userId));
        assertEquals(0, jdbc.queryForObject(
                "select count(*) from investfacil.refresh_tokens where user_id = ? and revoked_at is null",
                Integer.class, userId));
        assertEquals(0, jdbc.queryForObject(
                "select count(*) from investfacil.onboarding_profiles where user_id = ?"
                        + " and (income_cents is not null or health_score is not null)",
                Integer.class, userId));
    }

    private JsonNode json(MvcResult result) throws Exception {
        return mapper.readTree(result.getResponse().getContentAsByteArray());
    }
}
