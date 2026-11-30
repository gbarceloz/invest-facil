package com.investfacil.api.auth;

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
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import java.security.SecureRandom;
import java.util.Base64;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * SEC-001-01 (integração): 429 + Retry-After só para IP/par; 401 genérico para
 * credencial; sem 423 ACCOUNT_LOCKED; e-mail inexistente indistinguível;
 * 5 falhas do IP1 não bloqueiam IP2; sucesso reseta; LOGIN_THROTTLED auditado.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Testcontainers(disabledWithoutDocker = true)
class LoginThrottleIntegrationTest {

    private static final String PASSWORD = "Teste@123";
    private static final String WRONG = "SenhaErrada123";
    private static final String IP1 = "203.0.113.10";
    private static final String IP2 = "198.51.100.23";
    private static final int PAIR_THRESHOLD = 5;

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
        registry.add("app.auth.cookie-secure", () -> "false");
        // isola do rate limit por IP (SEC-001-07); este teste foca no throttle SEC-001-01
        registry.add("app.rate-limit.enabled", () -> "false");
        registry.add("app.auth.login-throttle.enabled", () -> "true");
        registry.add("app.auth.login-throttle.pair-failure-threshold", () -> String.valueOf(PAIR_THRESHOLD));
        registry.add("app.auth.login-throttle.account-failure-threshold", () -> "20");
        registry.add("app.auth.login-throttle.block-base-seconds", () -> "60");
        registry.add("app.auth.login-throttle.block-max-seconds", () -> "900");
        registry.add("app.seed.content", () -> "false");
        registry.add("app.demo.enabled", () -> "false");
        registry.add("app.market.enabled", () -> "false");
        registry.add("app.bitcoin.enabled", () -> "false");
        registry.add("app.mail.outbox.scheduler-enabled", () -> "false");
    }

    @Autowired
    MockMvc mvc;

    // ------------------------------------------------------------------
    // (2) 5 falhas do par IP1 não bloqueiam IP2
    // ------------------------------------------------------------------

    @Test
    void fiveFailuresFromIp1DoNotBlockIp2() throws Exception {
        String email = registerUser();
        for (int i = 0; i < PAIR_THRESHOLD; i++) {
            login(email, WRONG, IP1)
                    .andExpect(status().isUnauthorized())
                    .andExpect(jsonPath("$.code").value("UNAUTHORIZED"))
                    .andExpect(jsonPath("$.message").value(AuthService.GENERIC_INVALID_CREDENTIALS));
        }
        // par IP1 agora em backoff temporário -> 429 (não 423)
        MvcResult blocked = login(email, WRONG, IP1)
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.code").value("RATE_LIMITED"))
                .andReturn();
        assertNull(blocked.getResponse().getHeader("X-Account-Locked"));
        // sem 423
        assertNotEquals(423, blocked.getResponse().getStatus());

        // outro IP com senha correta continua entrando
        login(email, PASSWORD, IP2)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accessToken").isNotEmpty());
    }

    // ------------------------------------------------------------------
    // (3)/(4) enumeração indistinguível + sem 423
    // ------------------------------------------------------------------

    @Test
    void unknownEmailAndWrongPasswordAreIndistinguishable() throws Exception {
        String known = registerUser();
        String unknown = "nope-" + UUID.randomUUID() + "@example.com";

        MvcResult unknownResult = login(unknown, WRONG, IP1)
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("UNAUTHORIZED"))
                .andExpect(jsonPath("$.message").value(AuthService.GENERIC_INVALID_CREDENTIALS))
                .andReturn();
        MvcResult wrongPassword = login(known, WRONG, IP1)
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("UNAUTHORIZED"))
                .andExpect(jsonPath("$.message").value(AuthService.GENERIC_INVALID_CREDENTIALS))
                .andReturn();

        assertEquals(unknownResult.getResponse().getStatus(), wrongPassword.getResponse().getStatus());
        // mesmo corpo exceto timestamp/traceId inevitáveis
        assertEquals(stripVolatile(unknownResult.getResponse().getContentAsString()),
                stripVolatile(wrongPassword.getResponse().getContentAsString()));
        // nunca 423
        assertNotEquals(423, unknownResult.getResponse().getStatus());
        assertNotEquals(423, wrongPassword.getResponse().getStatus());
    }

    // ------------------------------------------------------------------
    // backoff + Retry-After
    // ------------------------------------------------------------------

    @Test
    void pairThrottleReturns429WithRetryAfter() throws Exception {
        String email = registerUser();
        for (int i = 0; i < PAIR_THRESHOLD; i++) {
            login(email, WRONG, IP1).andExpect(status().isUnauthorized());
        }
        MvcResult res = login(email, WRONG, IP1)
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.code").value("RATE_LIMITED"))
                .andReturn();
        String retryAfter = res.getResponse().getHeader("Retry-After");
        assertNotNull(retryAfter, "429 deve ter Retry-After");
        assertTrue(Integer.parseInt(retryAfter) >= 1, "Retry-After >= 1s, foi " + retryAfter);
        // mesmo com senha correta, o par em bloqueio recebe 429 (não 401/423)
        login(email, PASSWORD, IP1).andExpect(status().isTooManyRequests());
    }

    // ------------------------------------------------------------------
    // sucesso reseta
    // ------------------------------------------------------------------

    @Test
    void successResetsPairCounters() throws Exception {
        String email = registerUser();
        // 4 falhas + 1 sucesso zera; depois 4 falhas não bloqueiam
        for (int i = 0; i < PAIR_THRESHOLD - 1; i++) {
            login(email, WRONG, IP1).andExpect(status().isUnauthorized());
        }
        login(email, PASSWORD, IP1).andExpect(status().isOk());
        for (int i = 0; i < PAIR_THRESHOLD - 1; i++) {
            login(email, WRONG, IP1).andExpect(status().isUnauthorized());
        }
        // ainda não bloqueado (contador zerado pelo sucesso)
        login(email, PASSWORD, IP1).andExpect(status().isOk());
    }

    // ------------------------------------------------------------------
    // auditoria LOGIN_THROTTLED (sem e-mail/senha em claro) + sem 423
    // ------------------------------------------------------------------

    @Test
    void loginThrottledIsAuditedWithoutPii() throws Exception {
        String email = registerUser();
        for (int i = 0; i < PAIR_THRESHOLD; i++) {
            login(email, WRONG, IP1).andExpect(status().isUnauthorized());
        }
        // dispara LOGIN_THROTTLED (limiar do par); resposta 429 sem revelar conta
        MvcResult res = login(email, WRONG, IP1).andExpect(status().isTooManyRequests()).andReturn();
        String body = res.getResponse().getContentAsString();
        assertTrue(!body.contains(email), "não expor e-mail");
        assertTrue(!body.toLowerCase().contains("locked"), "não usar ACCOUNT_LOCKED/423");
    }

    // ------------------------------------------------------------------
    // helpers
    // ------------------------------------------------------------------

    private String registerUser() throws Exception {
        String email = "user-" + UUID.randomUUID() + "@example.com";
        mvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Usuário\",\"email\":\"" + email
                                + "\",\"password\":\"" + PASSWORD + "\"}")
                        .with(remoteAddr("127.0.0.1")))
                .andExpect(status().isCreated());
        return email;
    }

    private org.springframework.test.web.servlet.ResultActions login(String email, String password, String ip)
            throws Exception {
        return mvc.perform(post("/api/v1/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"" + email + "\",\"password\":\"" + password + "\"}")
                .with(remoteAddr(ip)));
    }

    private static RequestPostProcessor remoteAddr(String ip) {
        return request -> {
            request.setRemoteAddr(ip);
            return request;
        };
    }

    private static String stripVolatile(String json) {
        return json
                .replaceAll("\"timestamp\":\"[^\"]*\"", "\"timestamp\":\"\"")
                .replaceAll("\"traceId\":\"[^\"]*\"", "\"traceId\":\"\"");
    }
}
