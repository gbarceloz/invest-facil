package com.investfacil.migration;

import org.flywaydb.core.Flyway;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.Banner;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.WebApplicationType;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.autoconfigure.data.jpa.JpaRepositoriesAutoConfiguration;
import org.springframework.boot.autoconfigure.flyway.FlywayAutoConfiguration;
import org.springframework.boot.autoconfigure.jdbc.DataSourceAutoConfiguration;
import org.springframework.boot.autoconfigure.jdbc.DataSourceTransactionManagerAutoConfiguration;
import org.springframework.boot.autoconfigure.orm.jpa.HibernateJpaAutoConfiguration;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.context.annotation.Bean;

/**
 * Job de migration separado (SEC-001-11).
 *
 * <p>Aplica Flyway contra a identidade de migration, NÃƒO sobe servidor web,
 * NÃƒO inicializa JPA/scheduling/seed, NÃƒO carrega os componentes da aplicaÃ§Ã£o
 * (ex.: autenticaÃ§Ã£o, que exigiria {@code JWT_SECRET}) e ENCERRA com cÃ³digo
 * 0/1. A credencial de migration vive somente no ambiente deste job, nunca no
 * web service.
 *
 * <p>A conexÃ£o Flyway vem SOMENTE de {@code spring.flyway.url/user/password}
 * (no perfil {@code migrate}, ligados a {@code SPRING_FLYWAY_*}); nÃ£o reusa
 * {@code spring.datasource.*}. NÃ£o hÃ¡ auto-configuraÃ§Ã£o de {@code DataSource}
 * nem {@code FlywayMigrationInitializer}: a migration Ã© executada sÃ³ pelo
 * {@link MigrationRunner}.
 *
 * <p>InvocaÃ§Ã£o com a mesma imagem do web service:
 * {@code java -jar app.jar --spring.profiles.active=migrate}
 * (o {@code InvestFacilApplication.main} roteia automaticamente para cÃ¡ quando
 * o perfil {@code migrate} estÃ¡ ativo).
 */
@SpringBootApplication(
        scanBasePackages = "com.investfacil.api.migration",
        exclude = {
                DataSourceAutoConfiguration.class,
                FlywayAutoConfiguration.class,
                HibernateJpaAutoConfiguration.class,
                JpaRepositoriesAutoConfiguration.class,
                DataSourceTransactionManagerAutoConfiguration.class
        })
public class MigrationApplication {

    public static void main(String[] args) {
        SpringApplication app = new SpringApplication(MigrationApplication.class);
        app.setWebApplicationType(WebApplicationType.NONE);
        app.setBannerMode(Banner.Mode.OFF);
        app.setAdditionalProfiles("migrate");
        ConfigurableApplicationContext context = app.run(args);
        // cÃ³digo 0/1 a partir dos ExitCodeGenerator (MigrationRunner)
        System.exit(SpringApplication.exit(context));
    }

    /**
     * Flyway dedicado da identidade de migration. {@code spring.flyway.enabled}
     * segue {@code true} no perfil {@code migrate}; a execuÃ§Ã£o efetiva Ã© feita
     * pelo {@link MigrationRunner} (nÃ£o pelo {@code FlywayMigrationInitializer}).
     */
    @Bean
    public Flyway flyway(
            @Value("${spring.flyway.url}") String url,
            @Value("${spring.flyway.user}") String user,
            @Value("${spring.flyway.password}") String password,
            @Value("${spring.flyway.schemas:investfacil}") String schemas,
            @Value("${spring.flyway.locations:classpath:db/migration}") String[] locations) {
        return Flyway.configure()
                .dataSource(url, user, password)
                .schemas(schemas)
                .defaultSchema(schemas)
                .locations(locations)
                .load();
    }
}

