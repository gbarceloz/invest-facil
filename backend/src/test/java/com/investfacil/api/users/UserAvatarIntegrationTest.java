package com.investfacil.api.users;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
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

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.hamcrest.Matchers.nullValue;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Upload, leitura pública versionada, troca e remoção do avatar contra
 * PostgreSQL real. A imagem trafega como multipart e fica no banco.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Testcontainers(disabledWithoutDocker = true)
class UserAvatarIntegrationTest {

    private static final String JWT_SECRET;
    private static final byte[] PNG = Base64.getDecoder().decode(
            "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9Zl1sAAAAASUVORK5CYII=");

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
        registry.add("app.demo.enabled", () -> "false");
        registry.add("app.market.enabled", () -> "false");
        registry.add("app.bitcoin.enabled", () -> "false");
    }

    @Autowired
    MockMvc mvc;

    @Autowired
    ObjectMapper mapper;

    @Test
    void shouldUploadReadReplaceAndDeleteAvatar() throws Exception {
        String token = registerAndLogin("avatar-" + UUID.randomUUID() + "@example.com");
        MockMultipartFile file = new MockMultipartFile("file", "avatar.png", "image/png", PNG);

        MvcResult uploaded = mvc.perform(multipart("/api/v1/users/me/avatar")
                        .file(file)
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.avatarCustom").value(true))
                .andExpect(jsonPath("$.avatarUrl", containsString("/api/v1/users/")))
                .andExpect(jsonPath("$.avatarUrl", containsString("/avatar?v=")))
                .andReturn();

        JsonNode firstView = mapper.readTree(uploaded.getResponse().getContentAsString());
        String userId = firstView.path("id").asText();
        String firstUrl = firstView.path("avatarUrl").asText();
        assertNotNull(userId);

        // Leitura pública, sem Authorization.
        mvc.perform(get("/api/v1/users/{userId}/avatar", userId))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.IMAGE_PNG))
                .andExpect(content().bytes(PNG));

        // Troca: novo upload muda a versão da URL.
        Thread.sleep(5);
        MvcResult replaced = mvc.perform(multipart("/api/v1/users/me/avatar")
                        .file(file)
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.avatarCustom").value(true))
                .andReturn();
        String secondUrl = mapper.readTree(replaced.getResponse().getContentAsString())
                .path("avatarUrl").asText();
        assertNotEquals(firstUrl, secondUrl);

        // Remoção: some o avatar próprio e a leitura vira 404.
        mvc.perform(delete("/api/v1/users/me/avatar")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.avatarCustom").value(false))
                .andExpect(jsonPath("$.avatarUrl").value(nullValue()));

        mvc.perform(get("/api/v1/users/{userId}/avatar", userId))
                .andExpect(status().isNotFound());

        // DELETE idempotente.
        mvc.perform(delete("/api/v1/users/me/avatar")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.avatarCustom").value(false));
    }

    @Test
    void shouldRejectInvalidAndOversizedFilesAndRequireAuth() throws Exception {
        String token = registerAndLogin("avatar-invalid-" + UUID.randomUUID() + "@example.com");

        MockMultipartFile invalid = new MockMultipartFile(
                "file", "avatar.txt", "text/plain", "não é imagem".getBytes());
        mvc.perform(multipart("/api/v1/users/me/avatar")
                        .file(invalid)
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("AVATAR_INVALID"));

        MockMultipartFile oversized = new MockMultipartFile(
                "file", "avatar.png", "image/png", new byte[2 * 1024 * 1024 + 1]);
        mvc.perform(multipart("/api/v1/users/me/avatar")
                        .file(oversized)
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("AVATAR_TOO_LARGE"));

        MockMultipartFile valid = new MockMultipartFile("file", "avatar.png", "image/png", PNG);
        mvc.perform(multipart("/api/v1/users/me/avatar").file(valid))
                .andExpect(status().isUnauthorized());

        mvc.perform(get("/api/v1/users/{userId}/avatar", UUID.randomUUID()))
                .andExpect(status().isNotFound());
    }

    private String registerAndLogin(String email) throws Exception {
        mvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Avatar Teste","email":"%s","password":"Teste@123"}
                                """.formatted(email)))
                .andExpect(status().isCreated());

        MvcResult login = mvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\",\"password\":\"Teste@123\"}"))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode body = mapper.readTree(login.getResponse().getContentAsString());
        String token = body.path("accessToken").asText();
        assertNotNull(token);
        assertEquals(false, body.path("user").path("avatarCustom").asBoolean(false));
        return token;
    }
}
