package com.investfacil.api;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.investfacil.api.content.Lesson;
import com.investfacil.api.content.LessonExercise;
import com.investfacil.api.content.LessonExerciseRepository;
import com.investfacil.api.content.LessonRepository;
import com.investfacil.api.users.Role;
import com.investfacil.api.users.User;
import com.investfacil.api.users.UserRepository;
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

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Testcontainers(disabledWithoutDocker = true)
class LearningPlatformIntegrationTest {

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
        registry.add("app.seed.content", () -> "true");
        registry.add("app.demo.enabled", () -> "false");
        registry.add("app.market.enabled", () -> "false");
        registry.add("app.bitcoin.enabled", () -> "false");
    }

    @Autowired
    MockMvc mvc;

    @Autowired
    ObjectMapper mapper;

    @Autowired
    UserRepository users;

    @Autowired
    LessonRepository lessons;

    @Autowired
    LessonExerciseRepository exercises;

    @Test
    void module02CatalogCarriesUnitsMetadataSourcesAndPractice() throws Exception {
        mvc.perform(get("/api/v1/content/modules/orcamento-e-organizacao"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Orçamento e organização financeira"))
                .andExpect(jsonPath("$.units.length()").value(3))
                .andExpect(jsonPath("$.lessons.length()").value(9))
                .andExpect(jsonPath("$.lessons[0].contentType").value("TEXT"))
                .andExpect(jsonPath("$.lessons[0].hasVideo").value(false));

        mvc.perform(get("/api/v1/content/lessons/organizar-financas"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.description").isNotEmpty())
                .andExpect(jsonPath("$.objectives.length()").value(3))
                .andExpect(jsonPath("$.resources.length()").value(2))
                .andExpect(jsonPath("$.exercises[0].kind").value("REFLECTION"))
                .andExpect(jsonPath("$.contentType").value("TEXT"))
                .andExpect(jsonPath("$.hasVideo").value(false))
                .andExpect(jsonPath("$.hasQuiz").value(true));
    }

    @Test
    void textLessonCompletesOnQuizAndRecordsMasteryAndRecommendations() throws Exception {
        TestUser user = registerAndLogin("learner");
        MvcResult lessonResult = mvc.perform(get("/api/v1/content/lessons/organizar-financas"))
                .andExpect(status().isOk()).andReturn();
        JsonNode lesson = json(lessonResult);
        String lessonId = lesson.get("id").asText();

        mvc.perform(get("/api/v1/progress/lessons/" + lessonId)
                        .header("Authorization", bearer(user)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.contentType").value("TEXT"))
                .andExpect(jsonPath("$.requiresVideo").value(false))
                .andExpect(jsonPath("$.hasQuiz").value(true));

        MvcResult quizResult = mvc.perform(get("/api/v1/progress/lessons/" + lessonId + "/quiz")
                        .header("Authorization", bearer(user)))
                .andExpect(status().isOk()).andReturn();
        JsonNode questions = json(quizResult).get("questions");
        String answers = "{\"answers\":["
                + "{\"questionId\":\"" + questions.get(0).get("id").asText() + "\",\"selectedIndex\":1},"
                + "{\"questionId\":\"" + questions.get(1).get("id").asText() + "\",\"selectedIndex\":1},"
                + "{\"questionId\":\"" + questions.get(2).get("id").asText() + "\",\"selectedIndex\":2}"
                + "]}";
        mvc.perform(post("/api/v1/progress/lessons/" + lessonId + "/quiz")
                        .header("Authorization", bearer(user))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(answers))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.percent").value(100))
                .andExpect(jsonPath("$.passed").value(true))
                .andExpect(jsonPath("$.lessonCompleted").value(true))
                .andExpect(jsonPath("$.xpAwarded").value(80))
                .andExpect(jsonPath("$.results[0].conceptKey").value("diagnostico-financeiro"))
                .andExpect(jsonPath("$.results[0].explanation").isNotEmpty())
                .andExpect(jsonPath("$.results[0].correctOptionExplanation").isNotEmpty());

        MvcResult dashboardResult = mvc.perform(get("/api/v1/learning/dashboard")
                        .header("Authorization", bearer(user)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nextLesson.slug").value("o-que-e-dinheiro"))
                .andExpect(jsonPath("$.concepts.length()").value(3))
                .andExpect(jsonPath("$.mastery.learning").value(3))
                .andReturn();
        JsonNode dashboard = json(dashboardResult);
        assertEquals("LESSON", dashboard.get("nextActivity").get("type").asText());
        assertTrue(dashboard.get("track").get("modules").size() >= 2);
    }

    @Test
    void practiceIsIdempotentAndAwardsXpOnce() throws Exception {
        TestUser user = registerAndLogin("practice");
        Lesson lesson = lessons.findBySlug("organizar-financas").orElseThrow();
        LessonExercise exercise = exercises.findByLessonIdAndSlug(lesson.getId(),
                "retrato-financeiro").orElseThrow();
        String path = "/api/v1/learning/lessons/" + lesson.getId()
                + "/exercises/" + exercise.getSlug() + "/complete";
        String body = "{\"result\":\"COMPLETED\",\"reflection\":\"Teste\"}";

        mvc.perform(post(path).header("Authorization", bearer(user))
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.alreadyCompleted").value(false))
                .andExpect(jsonPath("$.xpAwarded").value(20));

        mvc.perform(post(path).header("Authorization", bearer(user))
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.alreadyCompleted").value(true))
                .andExpect(jsonPath("$.xpAwarded").value(0));
    }

    @Test
    void budgetAndReserveLabsAreDeterministic() throws Exception {
        TestUser user = registerAndLogin("labs");
        mvc.perform(post("/api/v1/labs/budget/evaluate")
                        .header("Authorization", bearer(user))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"monthlyIncome":3000,
                                 "expenses":[
                                   {"category":"Moradia","kind":"FIXED","amount":1500,"essential":true},
                                   {"category":"Lazer","kind":"VARIABLE","amount":300,"essential":false}
                                 ],
                                 "savingsGoal":300}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalExpenses").value(1800.0))
                .andExpect(jsonPath("$.surplus").value(1200.0))
                .andExpect(jsonPath("$.savingsRatePercent").value(40))
                .andExpect(jsonPath("$.classification").value("HEALTHY"));

        mvc.perform(post("/api/v1/labs/reserve/evaluate")
                        .header("Authorization", bearer(user))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"monthlyExpenses\":2000,\"months\":3,\"currentReserve\":1500}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.target").value(6000.0))
                .andExpect(jsonPath("$.gap").value(4500.0))
                .andExpect(jsonPath("$.progressPercent").value(25))
                .andExpect(jsonPath("$.status").value("PARTIAL"));
    }

    @Test
    void editorialWorkflowIsAdminOnlyAndValidatesTransitions() throws Exception {
        TestUser learner = registerAndLogin("editor-learner");
        mvc.perform(get("/api/v1/admin/content/lessons")
                        .header("Authorization", bearer(learner)))
                .andExpect(status().isForbidden());
        mvc.perform(get("/api/v1/admin/analytics/overview")
                        .header("Authorization", bearer(learner)))
                .andExpect(status().isForbidden());

        TestUser admin = registerAndLogin("editor-admin");
        User entity = users.findByEmailIgnoreCase(admin.email()).orElseThrow();
        entity.setRole(Role.ADMIN);
        users.save(entity);

        MvcResult list = mvc.perform(get("/api/v1/admin/content/lessons")
                        .header("Authorization", bearer(admin)))
                .andExpect(status().isOk()).andReturn();
        JsonNode lessonsJson = json(list);
        JsonNode target = null;
        for (JsonNode item : lessonsJson) {
            if ("organizar-financas".equals(item.get("slug").asText())) {
                target = item;
            }
        }
        assertNotNull(target);
        String id = target.get("id").asText();
        assertEquals("PUBLISHED", target.get("contentStatus").asText());
        assertEquals(0, target.get("validationIssues").size());

        mvc.perform(patch("/api/v1/admin/content/lessons/" + id)
                        .header("Authorization", bearer(admin))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"contentStatus\":\"DRAFT\"}"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("INVALID_CONTENT_TRANSITION"));

        mvc.perform(patch("/api/v1/admin/content/lessons/" + id)
                        .header("Authorization", bearer(admin))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"contentStatus\":\"IN_REVIEW\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.contentStatus").value("IN_REVIEW"));

        mvc.perform(patch("/api/v1/admin/content/lessons/" + id)
                        .header("Authorization", bearer(admin))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"contentStatus\":\"APPROVED\"}"))
                .andExpect(status().isOk());

        mvc.perform(patch("/api/v1/admin/content/lessons/" + id)
                        .header("Authorization", bearer(admin))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"contentStatus\":\"PUBLISHED\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.contentStatus").value("PUBLISHED"));

        mvc.perform(get("/api/v1/admin/analytics/overview")
                        .header("Authorization", bearer(admin)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.funnel.length()").value(5))
                .andExpect(jsonPath("$.topEvents").isArray());
    }

    private TestUser registerAndLogin(String prefix) throws Exception {
        String email = prefix + "-" + UUID.randomUUID() + "@example.com";
        mvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Aluno M13","email":"%s","password":"Teste@123"}
                                """.formatted(email)))
                .andExpect(status().isCreated());
        MvcResult login = mvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\",\"password\":\"Teste@123\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accessToken").isNotEmpty())
                .andReturn();
        return new TestUser(email, json(login).get("accessToken").asText());
    }

    private JsonNode json(MvcResult result) throws Exception {
        return mapper.readTree(result.getResponse().getContentAsString());
    }

    private static String bearer(TestUser user) {
        return "Bearer " + user.token();
    }

    private record TestUser(String email, String token) {
    }
}
