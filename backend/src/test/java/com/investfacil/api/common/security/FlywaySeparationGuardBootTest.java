package com.investfacil.api.common.security;

import com.investfacil.api.InvestFacilApplication;
import org.junit.jupiter.api.Test;
import org.springframework.boot.Banner;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.WebApplicationType;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.junit.jupiter.api.Assertions.fail;

/**
 * SEC-001-11 — confirma que o {@link FlywaySeparationGuard} é de fato
 * registrado e aplicado pela pilha do Spring Boot: um web service em
 * {@code prod} NÃO sobe quando recebe credencial de migration ou tem Flyway
 * habilitado. Falha antes da auto-configuração do Flyway/datasource.
 */
class FlywaySeparationGuardBootTest {

    private static SpringApplication app() {
        SpringApplication app = new SpringApplication(InvestFacilApplication.class);
        app.setWebApplicationType(WebApplicationType.NONE);
        app.setBannerMode(Banner.Mode.OFF);
        return app;
    }

    private static void assertGuardFails(SpringApplication app, String... args) {
        try {
            app.run(args);
            fail("startup em prod deveria falhar por SEC-001-11");
        } catch (Throwable t) {
            assertTrue(hasGuardCause(t),
                    "causa esperada FlywaySeparationGuard/SEC-001-11, obtido: " + t);
        }
    }

    private static boolean hasGuardCause(Throwable t) {
        for (Throwable cur = t; cur != null; cur = cur.getCause()) {
            if (cur.getMessage() != null && cur.getMessage().contains("SEC-001-11")) {
                return true;
            }
        }
        return false;
    }

    private static final String[] PROD_BASE = {
            "--spring.profiles.active=prod",
            "--SPRING_DATASOURCE_URL=jdbc:postgresql://localhost:5432/investfacil",
            "--SPRING_DATASOURCE_USERNAME=investfacil_runtime",
            "--SPRING_DATASOURCE_PASSWORD=x"
    };

    @Test
    void prodWebComSpringFlywayUserFalhaNoStartup() {
        assertGuardFails(app(), with(PROD_BASE,
                "--SPRING_FLYWAY_USER=investfacil_migrate"));
    }

    @Test
    void prodWebComSpringFlywayPasswordFalhaNoStartup() {
        assertGuardFails(app(), with(PROD_BASE,
                "--SPRING_FLYWAY_PASSWORD=x"));
    }

    @Test
    void prodWebComSpringFlywayUrlFalhaNoStartup() {
        assertGuardFails(app(), with(PROD_BASE,
                "--SPRING_FLYWAY_URL=jdbc:postgresql://localhost:5432/investfacil"));
    }

    @Test
    void prodWebComFlywayHabilitadoFalhaNoStartup() {
        assertGuardFails(app(), with(PROD_BASE,
                "--spring.flyway.enabled=true"));
    }

    @Test
    void prodWebLimpoNaoFalhaPorSeparacaoFlyway() {
        try {
            app().run(PROD_BASE);
        } catch (Throwable t) {
            assertFalse(hasGuardCause(t),
                    "boot limpo em prod nao pode falhar pelo FlywaySeparationGuard: " + t);
        }
    }
    private static String[] with(String[] base, String... extra) {
        String[] out = new String[base.length + extra.length];
        System.arraycopy(base, 0, out, 0, base.length);
        System.arraycopy(extra, 0, out, base.length, extra.length);
        return out;
    }
}
