package com.investfacil.api.fina;

import com.investfacil.api.config.AppProperties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.DayOfWeek;
import java.time.LocalDate;

/**
 * Gera insights proativos para quem já abriu a Fina e mantém preferências.
 * A fila de push existente aplica deduplicação e frequência. O scheduler não
 * envia conteúdo para a IA: a análise é determinística.
 */
@Component
public class FinaInsightScheduler {

    private static final Logger log = LoggerFactory.getLogger(FinaInsightScheduler.class);

    private final FinaPreferenceRepository preferences;
    private final FinaInsightService insights;
    private final AppProperties properties;

    public FinaInsightScheduler(FinaPreferenceRepository preferences,
                                FinaInsightService insights,
                                AppProperties properties) {
        this.preferences = preferences;
        this.insights = insights;
        this.properties = properties;
    }

    @Scheduled(cron = "0 30 9 * * *")
    public void generate() {
        if (!properties.getFina().isEnabled()
                || !properties.getFina().isSchedulerEnabled()) {
            return;
        }
        boolean monday = LocalDate.now().getDayOfWeek() == DayOfWeek.MONDAY;
        int generated = 0;
        for (FinaPreference preference : preferences.findByProactiveInsightsTrue()) {
            if ("OFF".equals(preference.getFrequency())) continue;
            if ("WEEKLY".equals(preference.getFrequency()) && !monday) continue;
            try {
                insights.refresh(preference.getUserId(), true);
                generated++;
            } catch (RuntimeException ex) {
                log.warn("Falha ao gerar insight da Fina: {}", ex.getClass().getSimpleName());
            }
        }
        if (generated > 0) {
            log.info("Fina insights refresh completed for {} users", generated);
        }
    }
}
