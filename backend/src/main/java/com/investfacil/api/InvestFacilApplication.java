package com.investfacil.api;

import com.investfacil.migration.MigrationApplication;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.autoconfigure.security.servlet.UserDetailsServiceAutoConfiguration;
import org.springframework.cache.annotation.EnableCaching;
import org.springframework.scheduling.annotation.EnableScheduling;

import java.util.Arrays;

/**
 * Backend principal do Invest FÃ¡cil â€” monÃ³lito modular.
 * <p>
 * MÃ³dulos (fronteira = pacote; comunicaÃ§Ã£o entre mÃ³dulos somente por
 * interfaces de serviÃ§o, nunca pelo repository de outro domÃ­nio):
 * <ul>
 *   <li>{@code common}      â€” envelope de erros, validaÃ§Ã£o, utilitÃ¡rios</li>
 *   <li>{@code auth}        â€” cadastro, login, refresh, verificaÃ§Ã£o de e-mail, reset</li>
 *   <li>{@code users}       â€” perfil e papÃ©is (USER/ADMIN)</li>
 *   <li>{@code content}     â€” categorias, mÃ³dulos, aulas, artigos</li>
 *   <li>{@code videos}      â€” metadados e fluxo de upload/leitura assinada (Supabase Storage)</li>
 *   <li>{@code progress}    â€” progresso do usuÃ¡rio, quizzes</li>
 *   <li>{@code gamification}â€” XP, nÃ­veis, conquistas</li>
 *   <li>{@code market}      â€” cotaÃ§Ãµes BTC/ETH (REST + cache; informativo)</li>
 * </ul>
 * SeguranÃ§a do PostgreSQL: schema {@code investfacil}, papÃ©is
 * {@code investfacil_migrate} (DDL) e {@code investfacil_app} (DML),
 * RLS negada por padrÃ£o â€” ver {@code db/migration/V2__postgres_security.sql}.
 */
@SpringBootApplication(exclude = UserDetailsServiceAutoConfiguration.class)
@EnableScheduling
@EnableCaching
public class InvestFacilApplication {

    public static void main(String[] args) {
        // SEC-001-11: perfil `migrate` roda o job separado de migration
        // (aplica Flyway e encerra), nunca o serviÃ§o web.
        if (isMigrateProfile(args)) {
            MigrationApplication.main(args);
            return;
        }
        SpringApplication.run(InvestFacilApplication.class, args);
    }

    /** {@code --spring.profiles.active=migrate} (args ou SPRING_PROFILES_ACTIVE). */
    static boolean isMigrateProfile(String[] args) {
        String active = null;
        for (String arg : args) {
            if (arg.startsWith("--spring.profiles.active=")) {
                active = arg.substring("--spring.profiles.active=".length());
                break;
            }
        }
        if (active == null) {
            active = System.getProperty("spring.profiles.active",
                    System.getenv("SPRING_PROFILES_ACTIVE"));
        }
        if (active == null || active.isBlank()) {
            return false;
        }
        return Arrays.stream(active.split(","))
                .map(String::trim)
                .anyMatch("migrate"::equals);
    }
}

