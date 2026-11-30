package com.investfacil.api.common.security;

import org.junit.jupiter.api.Test;
import org.springframework.mock.env.MockEnvironment;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * SEC-001-11 — testes de configuração do guard de separação Flyway/web.
 * Sem banco: o guard só inspeciona o {@code Environment}.
 */
class FlywaySeparationGuardTest {

    private final FlywaySeparationGuard guard = new FlywaySeparationGuard();

    private static MockEnvironment prod() {
        MockEnvironment env = new MockEnvironment();
        env.setActiveProfiles(FlywaySeparationGuard.PROD_PROFILE);
        return env;
    }

    // ---------- prod + Flyway habilitado => FALHA ----------

    @Test
    void prodComFlywayHabilitadoFalha() {
        MockEnvironment env = prod();
        env.setProperty(FlywaySeparationGuard.FLYWAY_ENABLED_PROPERTY, "true");
        IllegalStateException ex = assertThrows(IllegalStateException.class, () -> guard.verify(env));
        assertTrue(ex.getMessage().contains(FlywaySeparationGuard.FLYWAY_ENABLED_PROPERTY));
        assertTrue(ex.getMessage().contains("SEC-001-11"));
    }

    // ---------- prod + credencial de migration => FALHA ----------

    @Test
    void prodComSpringFlywayUserFalha() {
        MockEnvironment env = prod();
        env.setProperty(FlywaySeparationGuard.FLYWAY_ENABLED_PROPERTY, "false");
        env.setProperty("SPRING_FLYWAY_USER", "investfacil_migrate");
        IllegalStateException ex = assertThrows(IllegalStateException.class, () -> guard.verify(env));
        // nunca expõe o valor da credencial
        assertTrue(ex.getMessage().contains("SPRING_FLYWAY_USER"));
        assertTrue(!ex.getMessage().contains("investfacil_migrate"));
    }

    @Test
    void prodComSpringFlywayPasswordFalha() {
        MockEnvironment env = prod();
        env.setProperty(FlywaySeparationGuard.FLYWAY_ENABLED_PROPERTY, "false");
        env.setProperty("SPRING_FLYWAY_PASSWORD", "segredo-exemplo-nao-versionado");
        IllegalStateException ex = assertThrows(IllegalStateException.class, () -> guard.verify(env));
        assertTrue(ex.getMessage().contains("SPRING_FLYWAY_PASSWORD"));
        assertTrue(!ex.getMessage().contains("segredo-exemplo-nao-versionado"));
    }

    @Test
    void prodComSpringFlywayUrlFalha() {
        MockEnvironment env = prod();
        env.setProperty(FlywaySeparationGuard.FLYWAY_ENABLED_PROPERTY, "false");
        env.setProperty("SPRING_FLYWAY_URL", "jdbc:postgresql://exemplo/investfacil");
        assertThrows(IllegalStateException.class, () -> guard.verify(env));
    }

    @Test
    void prodComPropriedadeRelaxadaSpringFlywayUserFalha() {
        MockEnvironment env = prod();
        env.setProperty(FlywaySeparationGuard.FLYWAY_ENABLED_PROPERTY, "false");
        env.setProperty("spring.flyway.user", "investfacil_migrate");
        assertThrows(IllegalStateException.class, () -> guard.verify(env));
    }

    @Test
    void prodComPropriedadeRelaxadaSpringFlywayPasswordFalha() {
        MockEnvironment env = prod();
        env.setProperty(FlywaySeparationGuard.FLYWAY_ENABLED_PROPERTY, "false");
        env.setProperty("spring.flyway.password", "x");
        assertThrows(IllegalStateException.class, () -> guard.verify(env));
    }

    @Test
    void prodComPropriedadeRelaxadaSpringFlywayUrlFalha() {
        MockEnvironment env = prod();
        env.setProperty(FlywaySeparationGuard.FLYWAY_ENABLED_PROPERTY, "false");
        env.setProperty("spring.flyway.url", "jdbc:postgresql://exemplo/investfacil");
        assertThrows(IllegalStateException.class, () -> guard.verify(env));
    }

    // ---------- prod limpo => PASSA ----------

    @Test
    void prodSemFlywayEstruturadoESemCredencialPassa() {
        MockEnvironment env = prod();
        env.setProperty(FlywaySeparationGuard.FLYWAY_ENABLED_PROPERTY, "false");
        // web usa somente SPRING_DATASOURCE_*
        env.setProperty("SPRING_DATASOURCE_URL", "jdbc:postgresql://exemplo/investfacil");
        env.setProperty("SPRING_DATASOURCE_USERNAME", "investfacil_runtime");
        env.setProperty("SPRING_DATASOURCE_PASSWORD", "x");
        assertDoesNotThrow(() -> guard.verify(env));
    }

    @Test
    void credencialEmBrancoNaoContaComoPresente() {
        MockEnvironment env = prod();
        env.setProperty(FlywaySeparationGuard.FLYWAY_ENABLED_PROPERTY, "false");
        env.setProperty("SPRING_FLYWAY_USER", "   ");
        env.setProperty("spring.flyway.password", "");
        assertDoesNotThrow(() -> guard.verify(env));
    }

    // ---------- não-prod => sem restrição ----------

    @Test
    void naoProdComFlywayECredencialPassa() {
        MockEnvironment env = new MockEnvironment();
        env.setActiveProfiles("dev");
        env.setProperty(FlywaySeparationGuard.FLYWAY_ENABLED_PROPERTY, "true");
        env.setProperty("SPRING_FLYWAY_USER", "investfacil_migrate");
        assertDoesNotThrow(() -> guard.verify(env));
    }

    @Test
    void semProfileAlgumPassa() {
        assertDoesNotThrow(() -> guard.verify(new MockEnvironment()));
    }

    // ---------- job `migrate` => isento (tem credencial DDL por desenho) ----------

    @Test
    void prodComMigrateNaoBloqueiaOJobDeMigration() {
        MockEnvironment env = prod();
        env.addActiveProfile(FlywaySeparationGuard.MIGRATE_PROFILE);
        env.setProperty(FlywaySeparationGuard.FLYWAY_ENABLED_PROPERTY, "true");
        env.setProperty("SPRING_FLYWAY_USER", "investfacil_migrate");
        env.setProperty("SPRING_FLYWAY_PASSWORD", "x");
        env.setProperty("SPRING_FLYWAY_URL", "jdbc:postgresql://exemplo/investfacil");
        assertDoesNotThrow(() -> guard.verify(env));
    }
}
