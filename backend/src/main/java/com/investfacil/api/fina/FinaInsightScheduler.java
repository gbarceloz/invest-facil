package com.investfacil.api.fina;

import com.investfacil.api.config.AppProperties;
import com.investfacil.api.users.User;
import com.investfacil.api.users.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.DayOfWeek;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;

/**
 * A Fina analisa a jornada sozinha, sem o usuário escolher frequência.
 *
 * <ul>
 *   <li>Todo dia: leitura diária (só é persistida quando há movimentação no dia).</li>
 *   <li>Toda segunda: fechamento semanal, para contas com 7+ dias.</li>
 *   <li>Todo dia 1º: fechamento mensal, para contas com 30+ dias.</li>
 * </ul>
 *
 * <p>As janelas consideram desde a entrada da pessoa na plataforma. A IA não
 * calcula nada: a análise é determinística e a IA apenas interpreta o recorte,
 * quando configurada.</p>
 */
@Component
public class FinaInsightScheduler {

    private static final Logger log = LoggerFactory.getLogger(FinaInsightScheduler.class);
    private static final ZoneId ZONE = ZoneId.of("America/Sao_Paulo");

    private final UserRepository users;
    private final FinaInsightService insights;
    private final AppProperties properties;

    public FinaInsightScheduler(UserRepository users, FinaInsightService insights,
                                AppProperties properties) {
        this.users = users;
        this.insights = insights;
        this.properties = properties;
    }

    @Scheduled(cron = "0 30 9 * * *", zone = "America/Sao_Paulo")
    public void generate() {
        if (!properties.getFina().isEnabled()
                || !properties.getFina().isSchedulerEnabled()) {
            return;
        }
        LocalDate today = LocalDate.now(ZONE);
        int daily = 0;
        int weekly = 0;
        int monthly = 0;
        for (User user : users.findByDeletedAtIsNull()) {
            long days = daysSinceJoin(user);
            if (!shouldRun(FinaInsightPeriod.DAILY, today, days)) continue;
            try {
                insights.refresh(user.getId(), false, FinaInsightPeriod.DAILY);
                daily++;
                if (shouldRun(FinaInsightPeriod.WEEKLY, today, days)) {
                    insights.refresh(user.getId(), true, FinaInsightPeriod.WEEKLY);
                    weekly++;
                }
                if (shouldRun(FinaInsightPeriod.MONTHLY, today, days)) {
                    insights.refresh(user.getId(), true, FinaInsightPeriod.MONTHLY);
                    monthly++;
                }
            } catch (RuntimeException ex) {
                log.warn("Falha ao gerar análise da Fina: {}",
                        ex.getClass().getSimpleName());
            }
        }
        if (daily + weekly + monthly > 0) {
            log.info("Fina análises: {} diárias, {} semanais, {} mensais",
                    daily, weekly, monthly);
        }
    }

    static boolean shouldRun(FinaInsightPeriod period, LocalDate today, long daysSinceJoin) {
        if (daysSinceJoin < period.minimumDaysSinceJoin()) return false;
        return switch (period) {
            case DAILY -> true;
            case WEEKLY -> today.getDayOfWeek() == DayOfWeek.MONDAY;
            case MONTHLY -> today.getDayOfMonth() == 1;
        };
    }

    static long daysSinceJoin(User user) {
        if (user == null || user.getCreatedAt() == null) return 0;
        return Math.max(0, ChronoUnit.DAYS.between(user.getCreatedAt(), Instant.now()));
    }
}
