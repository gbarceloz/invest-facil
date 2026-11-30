package com.investfacil.api.migration;

import com.investfacil.migration.MigrationApplication;
import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.Test;
import org.springframework.boot.Banner;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.WebApplicationType;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DriverManagerDataSource;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * SEC-001-11 — teste de migration do job separado {@link MigrationApplication}
 * contra PostgreSQL REAL (Testcontainers, nunca H2).
 *
 * <p>Sobe o app NÃO-WEB no perfil {@code migrate}, injeta a credencial de
 * migration SOMENTE por {@code SPRING_FLYWAY_*}, aplica V1–V16 em banco limpo,
 * e o código de saída ({@code SpringApplication.exit}) é <b>0</b>. Não chama
 * {@code System.exit} aqui; testamos o {@code app.run(...)} diretamente. Não
 * requer {@code SPRING_DATASOURCE_*} nem {@code JWT_SECRET}.
 *
 * <p>Requer Docker. Sem Docker, o teste é pulado e a omissão é registrada como
 * limitação (nunca substituído por falso sucesso).
 */
@Testcontainers(disabledWithoutDocker = true)
class MigrationApplicationTestcontainersTest {

    private static final int TOTAL_MIGRATIONS = 16;

    @Container
    static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:17-alpine");

    @Test
    void migrationApplicationSeparadoAplicaV1aV16EEncerraZero() {
        SpringApplication app = new SpringApplication(MigrationApplication.class);
        app.setWebApplicationType(WebApplicationType.NONE);
        app.setBannerMode(Banner.Mode.OFF);
        app.setAdditionalProfiles("migrate");

        // credencial de MIGRATION somente via SPRING_FLYWAY_*; nada de SPRING_DATASOURCE_* nem JWT_SECRET
        ConfigurableApplicationContext context = app.run(
                "--SPRING_FLYWAY_URL=" + postgres.getJdbcUrl(),
                "--SPRING_FLYWAY_USER=" + postgres.getUsername(),
                "--SPRING_FLYWAY_PASSWORD=" + postgres.getPassword());

        int exitCode;
        try {
            // não-web
            assertEquals(WebApplicationType.NONE, app.getWebApplicationType());

            // Flyway configurado com a identidade de migration
            Flyway flyway = context.getBean(Flyway.class);
            assertEquals(com.investfacil.api.migration.MigrationRunner.class,
                    context.getBean(MigrationRunner.class).getClass());

            // job aplicou V1–V16 e validou
            JdbcTemplate jdbc = new JdbcTemplate(new DriverManagerDataSource(
                    postgres.getJdbcUrl(), postgres.getUsername(), postgres.getPassword()));
            Integer applied = jdbc.queryForObject(
                    "SELECT count(*) FROM investfacil.flyway_schema_history WHERE success = true AND type = 'SQL'",
                    Integer.class);
            assertEquals(TOTAL_MIGRATIONS, applied, "V1–V16 devem ser aplicadas pelo job migrate");
            Integer version = jdbc.queryForObject(
                    "SELECT max(CAST(version AS integer)) FROM investfacil.flyway_schema_history "
                            + "WHERE success = true AND type = 'SQL'",
                    Integer.class);
            assertEquals(TOTAL_MIGRATIONS, version);
            assertTrue(context.containsBean("flyway"), "bean Flyway presente");
            flyway.validate();

            exitCode = SpringApplication.exit(context);
        } finally {
            context.close();
        }
        assertEquals(0, exitCode, "job `migrate` deve encerrar com código 0");
    }
}


