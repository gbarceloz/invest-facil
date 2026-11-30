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

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Testcontainers(disabledWithoutDocker = true)
class FixedIncomeApiIntegrationTest {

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
    void cdiAndCdbMatchPublishedMath() throws Exception {
        String token = login("fixed-" + UUID.randomUUID() + "@example.com");

        mvc.perform(post("/api/v1/simulator/fixed-income/calculate")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"product":"CDI","initialAmount":1000,"monthlyContribution":0,
                                 "months":12,"annualRatePercent":12,"percentOfRate":100,
                                 "inflationPercent":4,"costsAmount":0}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.grossAmount").value(1120.00))
                .andExpect(jsonPath("$.taxAmount").value(0))
                .andExpect(jsonPath("$.termDays").value(365));

        mvc.perform(post("/api/v1/simulator/fixed-income/calculate")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"product":"CDB","initialAmount":1000,"monthlyContribution":0,
                                 "months":12,"annualRatePercent":12,"percentOfRate":0,
                                 "inflationPercent":0,"costsAmount":10,
                                 "startDate":"2026-01-01","endDate":"2027-01-01"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.termDays").value(365))
                .andExpect(jsonPath("$.taxRatePercent").value(17.50))
                .andExpect(jsonPath("$.taxAmount").value(20.98))
                .andExpect(jsonPath("$.netAmount").value(1088.93));
    }

    @Test
    void invalidDatesAndInputsReturn400() throws Exception {
        String token = login("fixed-bad-" + UUID.randomUUID() + "@example.com");

        mvc.perform(post("/api/v1/simulator/fixed-income/calculate")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"product":"CDB","initialAmount":1000,"monthlyContribution":0,
                                 "months":12,"annualRatePercent":12,"percentOfRate":0,
                                 "inflationPercent":0,"costsAmount":0,
                                 "startDate":"2026-01-02","endDate":"2026-01-01"}
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("FIXED_INCOME_INVALID_DATES"));

        mvc.perform(post("/api/v1/simulator/fixed-income/calculate")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"product":"CDB","initialAmount":-1,"monthlyContribution":0,
                                 "months":12,"annualRatePercent":12,"percentOfRate":0,
                                 "inflationPercent":0,"costsAmount":0}
                                """))
                .andExpect(status().isBadRequest());
    }

    private String login(String email) throws Exception {
        mvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Aluno Renda Fixa","email":"%s","password":"Teste@123"}
                                """.formatted(email)))
                .andExpect(status().isCreated());
        MvcResult login = mvc.perform(post("/api/v1/auth/mobile/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\",\"password\":\"Teste@123\"}"))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode json = mapper.readTree(login.getResponse().getContentAsByteArray());
        return json.get("accessToken").asText();
    }
}
