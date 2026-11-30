package com.investfacil.api.auth;

import com.investfacil.api.config.AppProperties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * Worker persistente da transactional outbox de e-mail (SEC-001-19).
 *
 * <p>Agendado ({@code @Scheduled}) processa periodicamente linhas persistidas
 * — sobrevive a restart porque o estado vive em {@code email_outbox}. Claim
 * {@code FOR UPDATE SKIP LOCKED} permite múltiplas instâncias/threads.
 * Desabilitável ({@code app.mail.outbox.scheduler-enabled=false}); só roda
 * com {@code MAIL_ENABLED=true}. Falhas são capturadas (nunca derrubam o
 * scheduler). Nenhum token/PII em log.</p>
 */
@Component
@ConditionalOnProperty(prefix = "app.mail.outbox", name = "scheduler-enabled",
        havingValue = "true", matchIfMissing = true)
public class EmailOutboxWorker {

    private static final Logger log = LoggerFactory.getLogger(EmailOutboxWorker.class);

    private final EmailOutboxService outbox;
    private final AppProperties properties;

    public EmailOutboxWorker(EmailOutboxService outbox, AppProperties properties) {
        this.outbox = outbox;
        this.properties = properties;
    }

    @Scheduled(
            fixedDelayString = "${app.mail.outbox.poll-ms:1000}",
            initialDelayString = "${app.mail.outbox.initial-delay-ms:2000}")
    public void scheduledProcessOutbox() {
        if (!properties.getMail().isEnabled() || !properties.getMail().getOutbox().isEnabled()) {
            return;
        }
        try {
            outbox.processOnce();
        } catch (RuntimeException ex) {
            // nunca propagar; scheduler continua
            log.warn("email-outbox scheduled run failed: {}", ex.getClass().getSimpleName());
        }
    }
}
