package com.investfacil.api.migration;

import org.junit.jupiter.api.Test;
import org.yaml.snakeyaml.Yaml;

import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * SEC-001-11 Ã¢â‚¬â€ testes de configuraÃƒÂ§ÃƒÂ£o da separaÃƒÂ§ÃƒÂ£o Flyway/web.
 * LÃƒÂª os arquivos versionados (sem segredos) e confere invariantes.
 */
class MigrationProfileConfigTest {

    private static Map<String, Object> yaml(String classpath) throws Exception {
        try (InputStream in = MigrationProfileConfigTest.class.getResourceAsStream(classpath)) {
            assertNotNull(in, "recurso ausente: " + classpath);
            return new Yaml().load(in);
        }
    }

    @SuppressWarnings("unchecked")
    private static Map<String, Object> child(Map<String, Object> map, String key) {
        Object value = map.get(key);
        assertTrue(value instanceof Map, "seÃƒÂ§ÃƒÂ£o ausente: " + key);
        return (Map<String, Object>) value;
    }

    // ---------- perfil `migrate` ----------

    @Test
    void perfilMigrateWebApplicationTypeNone() throws Exception {
        Map<String, Object> spring = child(yaml("/application-migrate.yml"), "spring");
        Map<String, Object> main = child(spring, "main");
        assertEquals("none", main.get("web-application-type"));
    }

    @Test
    void perfilMigrateHabilitaFlywayComCredenciaisSpringFlyway() throws Exception {
        Map<String, Object> spring = child(yaml("/application-migrate.yml"), "spring");
        Map<String, Object> flyway = child(spring, "flyway");
        assertEquals(Boolean.TRUE, flyway.get("enabled"));
        assertEquals("${SPRING_FLYWAY_URL}", flyway.get("url"));
        assertEquals("${SPRING_FLYWAY_USER}", flyway.get("user"));
        assertEquals("${SPRING_FLYWAY_PASSWORD}", flyway.get("password"));
        assertEquals("investfacil", flyway.get("schemas"));
        assertEquals("investfacil", flyway.get("default-schema"));
    }

    @Test
    void perfilMigrateNaoRecebeCredencialDeRuntimeComoFlyway() throws Exception {
        Map<String, Object> spring = child(yaml("/application-migrate.yml"), "spring");
        // sem spring.datasource.* no perfil: conexÃƒÂ£o Flyway vem sÃƒÂ³ de SPRING_FLYWAY_*
        assertFalse(spring.containsKey("datasource"),
                "perfil migrate nÃƒÂ£o deve reusar spring.datasource/SPRING_DATASOURCE_* como credencial Flyway");
        Map<String, Object> flyway = child(spring, "flyway");
        for (Object v : flyway.values()) {
            if (v instanceof String s) {
                assertFalse(s.contains("SPRING_DATASOURCE"),
                        "credencial Flyway nÃƒÂ£o pode apontar para SPRING_DATASOURCE_*");
            }
        }
    }

    @Test
    void perfilMigrateDesabilitaSchedulingESeed() throws Exception {
        Map<String, Object> raiz = yaml("/application-migrate.yml");
        Map<String, Object> spring = child(raiz, "spring");
        Map<String, Object> task = child(spring, "task");
        assertEquals(Boolean.FALSE, child(task, "scheduling").get("enabled"));
        Map<String, Object> app = child(raiz, "app");
        assertEquals(Boolean.FALSE, child(app, "seed").get("content"));
        assertEquals(Boolean.FALSE, child(app, "push").get("enabled"));
    }

    // ---------- perfil `prod` (web) ----------

    @Test
    void prodDesabilitaFlywayNoWeb() throws Exception {
        Map<String, Object> spring = child(yaml("/application-prod.yml"), "spring");
        Map<String, Object> flyway = child(spring, "flyway");
        assertEquals(Boolean.FALSE, flyway.get("enabled"));
        assertEquals("", flyway.get("url"));
        assertEquals("", flyway.get("user"));
        assertEquals("", flyway.get("password"));
    }

    @Test
    void prodNaoReferenciaCredencialDeMigration() throws Exception {
        Map<String, Object> spring = child(yaml("/application-prod.yml"), "spring");
        Map<String, Object> flyway = child(spring, "flyway");
        assertEquals(4, flyway.size(), "prod define enabled=false e credenciais Flyway vazias");
        assertEquals(Boolean.FALSE, flyway.get("enabled"));
        assertEquals("", flyway.get("url"));
        assertEquals("", flyway.get("user"));
        assertEquals("", flyway.get("password"));
    }

    // ---------- base `application.yml` ----------

        @Test
    void basePodeUsarDatasourceComoFallbackForaDeProd() throws Exception {
        Map<String, Object> spring = child(yaml("/application.yml"), "spring");
        Map<String, Object> flyway = child(spring, "flyway");
        // Em dev/teste o Flyway pode herdar o datasource local. O que nÃ£o pode
        // existir Ã© credencial de migration dedicada no web de produÃ§Ã£o; isso Ã©
        // validado em prodNaoReferenciaCredencialDeMigration e pelo guard.
        if (flyway.containsKey("url")) {
            assertTrue(String.valueOf(flyway.get("url")).contains("spring.datasource.url"),
                    "fallback do Flyway deve apontar para o datasource local");
        }
    }

    // ---------- render.yaml: web service sem SPRING_FLYWAY_* ----------

    @Test
    void renderYamlNaoInjetaSpringFlywayNoWebService() throws Exception {
        Path render = repoRoot().resolve("render.yaml");
        assertTrue(Files.exists(render), "render.yaml nÃƒÂ£o encontrado em " + render);
        String conteudo = Files.readString(render, StandardCharsets.UTF_8);
        assertFalse(java.util.regex.Pattern
                        .compile("key:\\s*SPRING_FLYWAY_", java.util.regex.Pattern.MULTILINE)
                        .matcher(conteudo).find(),
                "render.yaml nÃƒÂ£o pode injetar SPRING_FLYWAY_* no web service");
    }

    private static Path repoRoot() {
        Path base = Path.of(System.getProperty("user.dir")).toAbsolutePath();
        // user.dir = .../backend sob Surefire; render.yaml fica na raiz do repo
        Path candidato = base.resolve("render.yaml");
        if (Files.exists(candidato)) {
            return base;
        }
        Path pai = base.getParent();
        return pai != null ? pai : base;
    }
}