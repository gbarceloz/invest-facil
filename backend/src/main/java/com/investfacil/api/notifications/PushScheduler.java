package com.investfacil.api.notifications;

import com.investfacil.api.config.AppProperties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
public class PushScheduler {

    private static final Logger log = LoggerFactory.getLogger(PushScheduler.class);

    private final PushNotificationService push;
    private final AppProperties properties;

    public PushScheduler(PushNotificationService push, AppProperties properties) {
        this.push = push;
        this.properties = properties;
    }

    @Scheduled(fixedDelayString = "${app.push.retry-ms:60000}")
    public void deliverPending() {
        if (!properties.getPush().isEnabled()) return;
        try {
            push.deliverPending();
        } catch (RuntimeException ex) {
            log.warn("Falha ao processar fila de push: {}", ex.getClass().getSimpleName());
        }
    }

    @Scheduled(cron = "0 0 * * * *")
    public void sendReminders() {
        if (!properties.getPush().isEnabled()) return;
        try {
            push.sendDueReminders();
        } catch (RuntimeException ex) {
            log.warn("Falha ao gerar lembretes de push: {}", ex.getClass().getSimpleName());
        }
    }
}
