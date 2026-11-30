package com.investfacil.api.common.security;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.env.EnvironmentPostProcessor;
import org.springframework.core.Ordered;
import org.springframework.core.env.ConfigurableEnvironment;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;

import java.util.ArrayList;
import java.util.List;

/**
 * Guard de configuração (SEC-001-11): em produção o serviço WEB nunca pode
 * rodar Flyway nem receber credencial de migration.
 *
 * <p>Implementado como {@link EnvironmentPostProcessor} para falhar ANTES da
 * auto-configuração do Flyway — isto é, impede que um web service em
 * {@code prod} inicie e aplique migration silenciosamente mesmo que a
 * precedência de variáveis de ambiente sobrescreva
 * {@code spring.flyway.enabled=false}.
 *
 * <p>Regras (aplicadas somente com {@code prod} ativo e {@code migrate}
 * inativo; o job {@code migrate} precisa da credencial DDL e é tratado
 * separadamente):
 * <ul>
 *   <li>falha se {@code spring.flyway.enabled=true};</li>
 *   <li>falha se qualquer credencial/identidade de migration estiver presente:
 *       {@code SPRING_FLYWAY_URL}, {@code SPRING_FLYWAY_USER},
 *       {@code SPRING_FLYWAY_PASSWORD}, {@code spring.flyway.url},
 *       {@code spring.flyway.user}, {@code spring.flyway.password}.</li>
 * </ul>
 *
 * <p>Nenhum valor de credencial é incluído na mensagem de erro. O serviço web
 * em produção usa SOMENTE {@code SPRING_DATASOURCE_*}.
 */
public class FlywaySeparationGuard implements EnvironmentPostProcessor, Ordered {

    public static final String PROD_PROFILE = "prod";
    public static final String MIGRATE_PROFILE = "migrate";

    public static final String FLYWAY_ENABLED_PROPERTY = "spring.flyway.enabled";

    /** Nomes de variável de ambiente + nomes relaxados das propriedades. */
    public static final List<String> MIGRATION_CREDENTIAL_PROPERTIES = List.of(
            "SPRING_FLYWAY_URL", "SPRING_FLYWAY_USER", "SPRING_FLYWAY_PASSWORD",
            "spring.flyway.url", "spring.flyway.user", "spring.flyway.password");

    @Override
    public void postProcessEnvironment(ConfigurableEnvironment environment,
                                       SpringApplication application) {
        verify(environment);
    }

    /**
     * Valida a separação Flyway/web. Público para teste de configuração sem
     * subir uma aplicação.
     */
    public void verify(Environment environment) {
        boolean prod = environment.acceptsProfiles(Profiles.of(PROD_PROFILE));
        boolean migrate = environment.acceptsProfiles(Profiles.of(MIGRATE_PROFILE));
        if (!prod || migrate) {
            return;
        }

        List<String> violations = new ArrayList<>();

        boolean flywayEnabled = Boolean.TRUE.equals(
                environment.getProperty(FLYWAY_ENABLED_PROPERTY, Boolean.class, false));
        if (flywayEnabled) {
            violations.add(FLYWAY_ENABLED_PROPERTY + "=true no serviço web em prod");
        }

        List<String> presentCredentials = new ArrayList<>();
        for (String property : MIGRATION_CREDENTIAL_PROPERTIES) {
            String value = environment.getProperty(property);
            if (value != null && !value.isBlank()) {
                // registra só o NOME da propriedade, nunca o valor
                presentCredentials.add(property);
            }
        }
        if (!presentCredentials.isEmpty()) {
            violations.add("credencial de migration presente no serviço web em prod: "
                    + String.join(", ", presentCredentials));
        }

        if (!violations.isEmpty()) {
            throw new IllegalStateException(
                    "SEC-001-11: separação de credencial Flyway violada em prod. "
                            + String.join("; ", violations)
                            + ". O web service em prod usa somente SPRING_DATASOURCE_* "
                            + "com Flyway desabilitado; a credencial de migration "
                            + "(SPRING_FLYWAY_*) vai somente no job `migrate`.");
        }
    }

    @Override
    public int getOrder() {
        // roda por último, depois de todas as fontes de configuração serem aplicadas
        return Ordered.LOWEST_PRECEDENCE;
    }
}
