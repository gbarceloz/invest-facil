package com.investfacil.api;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.investfacil.api.market.MarketDtos;
import com.investfacil.api.market.MarketService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.http.MediaType;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import java.math.BigDecimal;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.Base64;
import java.util.List;
import java.util.UUID;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Testcontainers(disabledWithoutDocker = true)
class PaperTradingIntegrationTest {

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

    @MockBean
    MarketService market;

    @Autowired
    MockMvc mvc;

    @Autowired
    ObjectMapper mapper;

    @BeforeEach
    void quotes() {
        when(market.assets()).thenReturn(new MarketDtos.MarketResponse(
                List.of(new MarketDtos.AssetView("BTC", "Bitcoin",
                        new BigDecimal("100000.00"), new BigDecimal("1.20"),
                        new BigDecimal("1000000000.00"), "TEST", Instant.now())),
                "FRESH", Instant.now(), "Teste"));
    }

    @Test
    void shouldBuySellAndProtectAgainstDuplicateAndOverdraft() throws Exception {
        String access = login("paper-a-" + UUID.randomUUID() + "@example.com");
        String other = login("paper-b-" + UUID.randomUUID() + "@example.com");

        MvcResult created = mvc.perform(post("/api/v1/paper/portfolios")
                        .header("Authorization", "Bearer " + access)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Carteira teste\",\"initialBalance\":100000.00}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.cashBalance").value(100000.00))
                .andReturn();
        String id = json(created).get("id").asText();

        mvc.perform(post("/api/v1/paper/portfolios/" + id + "/orders")
                        .header("Authorization", "Bearer " + access)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"symbol":"BTC","side":"BUY","quantity":0.1,
                                 "fees":0,"idempotencyKey":"buy-1"}
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.cashBalance").value(90000.00))
                .andExpect(jsonPath("$.positions[0].quantity").value(0.1));

        mvc.perform(post("/api/v1/paper/portfolios/" + id + "/orders")
                        .header("Authorization", "Bearer " + access)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"symbol":"BTC","side":"BUY","quantity":0.1,
                                 "fees":0,"idempotencyKey":"buy-1"}
                                """))
                .andExpect(status().isConflict());

        mvc.perform(post("/api/v1/paper/portfolios/" + id + "/orders")
                        .header("Authorization", "Bearer " + access)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"symbol":"BTC","side":"SELL","quantity":0.05,
                                 "fees":0,"idempotencyKey":"sell-1"}
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.cashBalance").value(95000.00))
                .andExpect(jsonPath("$.positions[0].quantity").value(0.05));

        mvc.perform(post("/api/v1/paper/portfolios/" + id + "/orders")
                        .header("Authorization", "Bearer " + access)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"symbol":"BTC","side":"SELL","quantity":1,
                                 "fees":0,"idempotencyKey":"sell-2"}
                                """))
                .andExpect(status().isBadRequest());

        mvc.perform(post("/api/v1/paper/portfolios/" + id + "/orders")
                        .header("Authorization", "Bearer " + access)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"symbol":"BTC","side":"SELL","quantity":0.05,
                                 "fees":0,"idempotencyKey":"sell-3"}
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.cashBalance").value(100000.00))
                .andExpect(jsonPath("$.positions.length()").value(0))
                .andExpect(jsonPath("$.recentOrders[0].realizedPnl").value(0.0));

        mvc.perform(post("/api/v1/paper/portfolios/" + id + "/orders")
                        .header("Authorization", "Bearer " + access)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"symbol":"BTC","side":"BUY","quantity":10,
                                 "fees":0,"idempotencyKey":"buy-2"}
                                """))
                .andExpect(status().isBadRequest());

        mvc.perform(get("/api/v1/paper/portfolios/" + id)
                        .header("Authorization", "Bearer " + other))
                .andExpect(status().isNotFound());
    }

    private String login(String email) throws Exception {
        MvcResult register = mvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Aluno Paper","email":"%s","password":"Teste@123"}
                                """.formatted(email)))
                .andExpect(status().isCreated())
                .andReturn();
        String verify = json(register).get("devVerificationToken").asText();
        mvc.perform(post("/api/v1/auth/verify-email")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"token\":\"" + verify + "\"}"))
                .andExpect(status().isOk());
        MvcResult login = mvc.perform(post("/api/v1/auth/mobile/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\",\"password\":\"Teste@123\"}"))
                .andExpect(status().isOk())
                .andReturn();
        return json(login).get("accessToken").asText();
    }

    private JsonNode json(MvcResult result) throws Exception {
        return mapper.readTree(result.getResponse().getContentAsByteArray());
    }
}
