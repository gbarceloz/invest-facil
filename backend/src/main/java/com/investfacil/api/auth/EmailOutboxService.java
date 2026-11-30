package com.investfacil.api.auth;

import com.investfacil.api.config.AppProperties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.task.TaskExecutor;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.RejectedExecutionException;
import java.util.concurrent.atomic.AtomicBoolean;

/**
 * Transactional Outbox persistente de e-mail (SEC-001-19).
 *
 * <p>Produtor: {@link #enqueue(UUID, EmailTokenType, UUID)} é chamado DENTRO
 * da transação de negócio ({@code register}/{@code resendVerification}/
 * {@code forgotPassword}); NÃO chama provedor. Se {@code MAIL_ENABLED=false}
 * ou outbox desligada, NÃO enfileira. Rollback da operação = nenhum e-mail;
 * commit = linha persistida atomicamente.</p>
 *
 * <p>Worker: claim {@code FOR UPDATE SKIP LOCKED}, status
 * PENDING/SENDING/SENT/FAILED, retry limitado + backoff, recuperação de
 * SENDING órfão, dedupe/idempotência. Provedor é chamado FORA de transação
 * com timeouts. Fila de processamento LIMITADA (executor). Nunca propaga
 * falha de e-mail para o fluxo de negócio.</p>
 */
@Service
public class EmailOutboxService {

    private static final Logger log = LoggerFactory.getLogger(EmailOutboxService.class);

    private final EmailOutboxStore store;
    private final EmailService email;
    private final AppProperties properties;
    private final TaskExecutor executor;
    private final EmailOutboxSchema schema;
    private final AtomicBoolean schemaWarned = new AtomicBoolean(false);

    public EmailOutboxService(EmailOutboxStore store, EmailService email,
                              AppProperties properties,
                              EmailOutboxSchema schema,
                              @org.springframework.beans.factory.annotation.Qualifier(
                                      EmailOutboxExecutorConfig.EXECUTOR_BEAN_NAME) TaskExecutor executor) {
        this.store = store;
        this.email = email;
        this.properties = properties;
        this.schema = schema;
        this.executor = executor;
    }

    // ------------------------------------------------------------------
    // Produtor
    // ------------------------------------------------------------------

    /**
     * Enfileira na MESMA transação. No-op quando {@code MAIL_ENABLED=false}
     * ou outbox desligada. Idempotente por chave de dedupe. NUNCA chama
     * provedor. NUNCA persiste token cru — apenas referência ao token.
     */
    public void enqueue(UUID userId, EmailTokenType type, UUID emailTokenId) {
        if (!properties.getMail().isEnabled()) {
            return; // MAIL_ENABLED=false => não enfileirar
        }
        if (!properties.getMail().getOutbox().isEnabled()) {
            return;
        }
        if (userId == null || type == null || emailTokenId == null) {
            return;
        }
        if (!schema.isAvailable()) {
            if (schemaWarned.compareAndSet(false, true)) {
                log.warn("email-outbox table not available; enqueue skipped until V20 is applied");
            }
            return;
        }
        schemaWarned.set(false);
        String dedupeKey = type.name() + ":" + emailTokenId;
        int maxAttempts = properties.getMail().getOutbox().getMaxAttempts();
        store.enqueue(userId, type, emailTokenId, dedupeKey, maxAttempts, Instant.now());
    }

    // ------------------------------------------------------------------
    // Worker persistente
    // ------------------------------------------------------------------

    /**
     * Um ciclo: reivindica até batch-size linhas e despacha ao executor
     * LIMITADO. Rejeição de executor devolve a linha a PENDING. Nunca lança.
     * Se {@code MAIL_ENABLED=false} ou outbox desligada, não faz nada.
     */
    public int processOnce() {
        if (!properties.getMail().isEnabled() || !properties.getMail().getOutbox().isEnabled()) {
            return 0;
        }
        if (!schema.isAvailable()) {
            return 0;
        }
        schemaWarned.set(false);
        AppProperties.Outbox cfg = properties.getMail().getOutbox();
        Instant now = Instant.now();
        List<UUID> ids;
        try {
            ids = store.claim(cfg.getBatchSize(), now, now.minusMillis(Math.max(0, cfg.getSendingStaleMs())));
        } catch (RuntimeException ex) {
            log.warn("email-outbox claim failed: {}", ex.getClass().getSimpleName());
            return 0;
        }
        int dispatched = 0;
        for (UUID id : ids) {
            try {
                executor.execute(() -> process(id));
                dispatched++;
            } catch (RejectedExecutionException ex) {
                // executor limitado saturado: não perder; volta a PENDING
                log.warn("email-outbox executor saturated; requeue id={}", id);
                store.requeue(id, Instant.now());
            }
        }
        return dispatched;
    }

    /**
     * Variante síncrona (testes/uso manual): claim + processa inline, sem
     * executor. Nunca lança.
     */
    public int processOnceSynchronously() {
        if (!properties.getMail().isEnabled() || !properties.getMail().getOutbox().isEnabled()) {
            return 0;
        }
        if (!schema.isAvailable()) {
            return 0;
        }
        schemaWarned.set(false);
        AppProperties.Outbox cfg = properties.getMail().getOutbox();
        Instant now = Instant.now();
        List<UUID> ids;
        try {
            ids = store.claim(cfg.getBatchSize(), now, now.minusMillis(Math.max(0, cfg.getSendingStaleMs())));
        } catch (RuntimeException ex) {
            log.warn("email-outbox claim failed: {}", ex.getClass().getSimpleName());
            return 0;
        }
        for (UUID id : ids) {
            process(id);
        }
        return ids.size();
    }

    /** Processa uma linha reivindicada. Provedor FORA de transação. Nunca lança. */
    public void process(UUID id) {
        AppProperties.Outbox cfg = properties.getMail().getOutbox();
        long backoffMs = Math.max(1, cfg.getBackoffMs());
        try {
            Optional<PreparedEmail> prepared = store.prepare(id, Instant.now());
            if (prepared.isEmpty()) {
                return; // não está SENDING / já resolvido / indisponível
            }
            try {
                email.send(prepared.get());            // fora de qualquer transação
                store.markSent(id, Instant.now());      // transação curta própria
            } catch (RuntimeException ex) {
                // falha do provedor: retry limitado + backoff; sem token/PII em log
                store.markRetryOrFailed(id, sanitize(ex), Instant.now(), backoffMs);
                log.warn("email-outbox delivery failed id={} attempts-pending retry", id);
            }
        } catch (RuntimeException ex) {
            // blindagem: nunca propaga; tenta não deixar SENDING preso
            log.warn("email-outbox process error id={}: {}", id, ex.getClass().getSimpleName());
            try {
                store.markRetryOrFailed(id, sanitize(ex), Instant.now(), backoffMs);
            } catch (RuntimeException ignored) {
                // mantém SENDING; recuperação de SENDING órfão reivindica depois
            }
        }
    }

    // ------------------------------------------------------------------

    /** Sanitiza erro p/ persistência em last_error: sem token/PII, truncado. */
    public static String sanitize(RuntimeException ex) {
        String msg = ex.getMessage();
        String base = ex.getClass().getSimpleName();
        if (msg == null || msg.isBlank()) {
            return base;
        }
        // nunca persistir token/PII: remove qualquer coisa que pareça token/link/e-mail
        String cleaned = msg
                .replaceAll("(?i)token[=:][^\\s&\"']+", "token=[redacted]")
                .replaceAll("https?://\\S+", "[url-redacted]")
                .replaceAll("[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}", "[email-redacted]");
        cleaned = cleaned.replace('\n', ' ').replace('\r', ' ').trim();
        String out = base + ": " + cleaned;
        return out.length() > 300 ? out.substring(0, 300) : out;
    }
}
