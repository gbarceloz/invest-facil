package com.investfacil.api.migration;

import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.Test;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.ResultSet;
import java.sql.Statement;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * SEC-001-11 — teste de migration do job `migrate` contra PostgreSQL REAL
 * (Testcontainers, nunca H2).
 *
 * <p>Reproduz o que o perfil {@code migrate} + {@link MigrationApplication} +
 * {@link MigrationRunner} fazem: Flyway conectado com a identidade de migration
 * ({@code SPRING_FLYWAY_*}), aplica V1–V16 em banco limpo, valida o histórico,
 * e o job retorna código 0. Reexecução é idempotente (nada pendente).
 *
 * <p>Requer Docker. Sem Docker, o teste é pulado e a omissão é registrada
 * como limitação (nunca substituído por falso sucesso).
 */
@Testcontainers(disabledWithoutDocker = true)
class MigrationJobTestcontainersTest {

    private static final int TOTAL_MIGRATIONS = 16;

    @Container
    static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:17-alpine");

    @Test
    void migrateJobAplicaV1aV16EEncerraZero() throws Exception {
        Flyway flyway = Flyway.configure()
                // credencial de MIGRATION, separada da identidade de runtime do web
                .dataSource(postgres.getJdbcUrl(), postgres.getUsername(), postgres.getPassword())
                .schemas("investfacil")
                .defaultSchema("investfacil")
                .locations("classpath:db/migration")
                .load();

        MigrationRunner runner = new MigrationRunner(flyway);

        int exitCode = runner.runMigration();
        assertEquals(0, exitCode, "job `migrate` deve encerrar com código 0");

        try (Connection conn = DriverManager.getConnection(
                postgres.getJdbcUrl(), postgres.getUsername(), postgres.getPassword());
             Statement st = conn.createStatement()) {

            ResultSet ok = st.executeQuery(
                    "SELECT count(*) FROM investfacil.flyway_schema_history "
                            + "WHERE success = true AND type = 'SQL'");
            ok.next();
            assertEquals(TOTAL_MIGRATIONS, ok.getInt(1), "V1–V16 devem ser aplicadas");

            ResultSet failed = st.executeQuery(
                    "SELECT count(*) FROM investfacil.flyway_schema_history WHERE success = false");
            failed.next();
            assertEquals(0, failed.getInt(1), "nenhuma migration falhada");

            ResultSet version = st.executeQuery(
                    "SELECT max(CAST(version AS integer)) FROM investfacil.flyway_schema_history "
                            + "WHERE success = true AND type = 'SQL'");
            version.next();
            assertEquals(TOTAL_MIGRATIONS, version.getInt(1), "versão atual deve ser 16");

            // schema da aplicação foi criado pelo Flyway
            ResultSet schema = st.executeQuery(
                    "SELECT count(*) FROM pg_namespace WHERE nspname = 'investfacil'");
            schema.next();
            assertTrue(schema.getInt(1) == 1, "schema investfacil deve existir");
        }

        // segunda execução: nada pendente, continua encerrado com 0 (idempotente)
        assertEquals(0, runner.runMigration(), "reexecução sem pendências deve encerrar com 0");
    }

    @Test
    void migrateJobFalhaEEncerraUmEmErro() {
        // Flyway apontando para schema impossível => migration falha => código 1, sem lançar
        Flyway flyway = Flyway.configure()
                .dataSource("jdbc:postgresql://localhost:1/inexistente",
                        "usuario-inexistente", "senha-inexistente")
                .schemas("investfacil")
                .defaultSchema("investfacil")
                .locations("classpath:db/migration")
                .load();
        MigrationRunner runner = new MigrationRunner(flyway);
        assertEquals(1, runner.runMigration(), "falha de migration deve encerrar com código 1");
    }
}
