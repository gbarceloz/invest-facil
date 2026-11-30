package com.investfacil.api.migration;

import org.flywaydb.core.Flyway;
import org.flywaydb.core.api.output.MigrateResult;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.ExitCodeGenerator;
import org.springframework.context.annotation.Profile;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

/**
 * Executor da migration no perfil {@code migrate} (SEC-001-11).
 *
 * <p>Aplica todas as migrations pendentes ({@link Flyway#migrate()}), valida o
 * histórico ({@link Flyway#validate()}) e produz código de saída
 * <b>0</b> (sucesso) ou <b>1</b> (falha) via {@link ExitCodeGenerator}; o
 * {@link MigrationApplication} encerra a JVM com esse código. Nenhuma
 * credencial é registrada em logs. A lógica está em {@link #runMigration()}
 * para permitir teste sem encerrar o JVM.
 */
@Component
@Profile("migrate")
@Order(Ordered.LOWEST_PRECEDENCE)
public class MigrationRunner implements ApplicationRunner, ExitCodeGenerator {

    private static final Logger log = LoggerFactory.getLogger(MigrationRunner.class);

    private final Flyway flyway;
    private int exitCode;

    public MigrationRunner(Flyway flyway) {
        this.flyway = flyway;
    }

    @Override
    public void run(ApplicationArguments args) {
        this.exitCode = runMigration();
    }

    @Override
    public int getExitCode() {
        return exitCode;
    }

    /**
     * Aplica migrations pendentes e valida o schema.
     *
     * @return {@code 0} se tudo aplicado/validado; {@code 1} em qualquer falha
     */
    public int runMigration() {
        try {
            MigrateResult result = flyway.migrate();
            flyway.validate();
            log.info("Flyway migration concluída com sucesso: {} migration(s) aplicada(s) nesta execução",
                    result.migrationsExecuted);
            return 0;
        } catch (RuntimeException ex) {
            // Sem valores de credencial; Flyway não inclui senha na mensagem,
            // mas registramos só a causa para manter o log limpo.
            log.error("Flyway migration falhou; nada foi confirmado. Causa: {}",
                    ex.getClass().getSimpleName());
            return 1;
        }
    }
}
