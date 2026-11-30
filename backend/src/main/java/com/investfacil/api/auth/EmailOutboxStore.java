package com.investfacil.api.auth;

import com.investfacil.api.common.context.UserContext;
import com.investfacil.api.common.security.TokenHasher;
import com.investfacil.api.users.User;
import com.investfacil.api.users.UserRepository;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * Camada transacional da outbox de e-mail (SEC-001-19).
 *
 * <p>Enqueue (produtor) participa da MESMA transação da operação de negócio
 * ({@link Propagation#REQUIRED}); rollback da operação desfaz o enqueue e
 * commit persiste atomicamente. O provedor de e-mail NÃO é chamado aqui.</p>
 *
 * <p>Operações do worker usam {@link Propagation#REQUIRES_NEW} curtas e
 * SEPARADAS: claim (FOR UPDATE SKIP LOCKED), prepare (regenera token_hash,
 * lê dados mínimos, COMMIT) e finalize (SENT/PENDING-retry/FAILED) — nenhuma
 * transação de banco fica aberta durante a chamada ao provedor.</p>
 */
@Service
public class EmailOutboxStore {

    private static final String CLAIM_SELECT = """
            SELECT id FROM investfacil.email_outbox
             WHERE (status = 'PENDING' AND next_attempt_at <= ?1)
                OR (status = 'SENDING' AND locked_at IS NOT NULL AND locked_at < ?2)
             ORDER BY created_at ASC
             LIMIT ?3
             FOR UPDATE SKIP LOCKED
            """;

    private static final String CLAIM_UPDATE = """
            UPDATE investfacil.email_outbox
               SET status = 'SENDING', locked_at = ?2, attempts = attempts + 1, updated_at = ?2
             WHERE id = ?1
            """;

    private static final String ENQUEUE = """
            INSERT INTO investfacil.email_outbox
                (id, user_id, email_token_id, email_type, dedupe_key, status,
                 attempts, max_attempts, next_attempt_at, created_at, updated_at)
            VALUES (gen_random_uuid(), ?1, ?2, ?3, ?4, 'PENDING', 0, ?5, ?6, ?6, ?6)
            ON CONFLICT (dedupe_key) DO NOTHING
            """;

    @PersistenceContext
    private EntityManager em;

    private final EmailOutboxRepository outbox;
    private final EmailTokenRepository emailTokens;
    private final UserRepository users;
    private final UserContext context;

    public EmailOutboxStore(EmailOutboxRepository outbox, EmailTokenRepository emailTokens,
                            UserRepository users, UserContext context) {
        this.outbox = outbox;
        this.emailTokens = emailTokens;
        this.users = users;
        this.context = context;
    }

    // ------------------------------------------------------------------
    // Produtor — MESMA transação da operação de negócio
    // ------------------------------------------------------------------

    /**
     * Enfileira um e-mail transacional na transação corrente. Idempotente por
     * {@code dedupeKey} ({@code ON CONFLICT (dedupe_key) DO NOTHING}). NÃO
     * chama provedor. NÃO persiste token cru — apenas referência ao
     * {@code email_tokens}.
     */
    @Transactional(propagation = Propagation.REQUIRED)
    public void enqueue(UUID userId, EmailTokenType type, UUID emailTokenId, String dedupeKey,
                        int maxAttempts, Instant now) {
        em.createNativeQuery(ENQUEUE)
                .setParameter(1, userId)
                .setParameter(2, emailTokenId)
                .setParameter(3, type.name())
                .setParameter(4, dedupeKey)
                .setParameter(5, Math.max(1, maxAttempts))
                .setParameter(6, now)
                .executeUpdate();
    }

    // ------------------------------------------------------------------
    // Worker — claim FOR UPDATE SKIP LOCKED (transação curta própria)
    // ------------------------------------------------------------------

    /**
     * Reivindica até {@code limit} linhas prontas ({@code PENDING} vencidas ou
     * {@code SENDING} órfão antigo) com {@code FOR UPDATE SKIP LOCKED} e as
     * marca {@code SENDING} na MESMA transação curta. Concorrência segura:
     * dois workers nunca reivindicam a mesma linha. Devolve os ids.
     */
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public List<UUID> claim(int limit, Instant now, Instant staleBefore) {
        int bounded = Math.max(1, limit);
        @SuppressWarnings("unchecked")
        List<Object> rows = em.createNativeQuery(CLAIM_SELECT)
                .setParameter(1, now)
                .setParameter(2, staleBefore)
                .setParameter(3, bounded)
                .getResultList();
        List<UUID> ids = new ArrayList<>(rows.size());
        for (Object row : rows) {
            UUID id = (row instanceof UUID u) ? u : UUID.fromString(row.toString());
            em.createNativeQuery(CLAIM_UPDATE)
                    .setParameter(1, id)
                    .setParameter(2, now)
                    .executeUpdate();
            ids.add(id);
        }
        em.flush();
        return ids;
    }

    /**
     * Prepara o envio numa transação curta que COMMITA antes do provedor:
     * valida a linha SENDING, carrega dados mínimos do usuário e do token,
     * REGENERA um novo {@code token_hash} em {@code email_tokens} (nunca
     * persiste token cru) e devolve um {@link PreparedEmail}. Vazio se a
     * linha não estiver mais SENDING, token inválido/usado/expirado ou
     * usuário ausente.
     */
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public Optional<PreparedEmail> prepare(UUID id, Instant now) {
        EmailOutbox row = outbox.findById(id).orElse(null);
        if (row == null || row.getStatus() != EmailOutboxStatus.SENDING) {
            return Optional.empty();
        }
        UUID userId = row.getUserId();

        // RLS: contexto transacional do próprio dono; reaplica e restaura.
        UserContext.Snapshot previous = context.snapshot();
        try {
            context.setUser(userId, "USER");
            context.applyToCurrentTransaction();

            User user = users.findById(userId).orElse(null);
            if (user == null || user.getEmail() == null || user.getEmail().isBlank()) {
                markFailedInPlace(row, "user-unavailable", now);
                return Optional.empty();
            }

            UUID tokenId = row.getEmailTokenId();
            EmailToken token = tokenId == null ? null : emailTokens.findById(tokenId).orElse(null);
            if (token == null || token.getUsedAt() != null
                    || token.getExpiresAt() == null || !token.getExpiresAt().isAfter(now)) {
                markFailedInPlace(row, "token-unavailable", now);
                return Optional.empty();
            }

            // Regenera o token: nada de token cru persistido; só hash SHA-256.
            String rawToken = TokenHasher.randomToken();
            token.setTokenHash(TokenHasher.sha256Hex(rawToken));
            emailTokens.save(token);
            em.flush();

            return Optional.of(new PreparedEmail(
                    id, user.getEmail(), user.getName(), row.getEmailType(), rawToken));
        } finally {
            restoreContext(previous);
        }
    }

    // ------------------------------------------------------------------
    // Worker — finalize (transação curta própria; fora do provedor)
    // ------------------------------------------------------------------

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void markSent(UUID id, Instant now) {
        EmailOutbox row = outbox.findById(id).orElse(null);
        if (row == null) {
            return;
        }
        row.setStatus(EmailOutboxStatus.SENT);
        row.setSentAt(now);
        row.setLockedAt(null);
        row.setLastError(null);
        outbox.save(row);
    }

    /**
     * Falha do provedor: retry limitado com backoff; FAILED quando
     * attempts >= maxAttempts. {@code attempts} já foi incrementado no claim.
     * Erro sanitizado. Volta a PENDING com next_attempt_at no futuro.
     */
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void markRetryOrFailed(UUID id, String sanitizedError, Instant now, long backoffBaseMs) {
        EmailOutbox row = outbox.findById(id).orElse(null);
        if (row == null) {
            return;
        }
        row.setLastError(sanitizedError);
        row.setLockedAt(null);
        if (row.getAttempts() >= row.getMaxAttempts()) {
            row.setStatus(EmailOutboxStatus.FAILED);
        } else {
            row.setStatus(EmailOutboxStatus.PENDING);
            row.setNextAttemptAt(now.plusMillis(backoff(backoffBaseMs, row.getAttempts())));
        }
        outbox.save(row);
    }

    /** Linha reivindicada mas não processada (ex.: executor saturado): devolve a PENDING. */
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void requeue(UUID id, Instant now) {
        EmailOutbox row = outbox.findById(id).orElse(null);
        if (row == null) {
            return;
        }
        row.setStatus(EmailOutboxStatus.PENDING);
        row.setLockedAt(null);
        row.setAttempts(Math.max(0, row.getAttempts() - 1));
        row.setNextAttemptAt(now);
        outbox.save(row);
    }

    /** Token/usuário indisponível na preparação: falha sem retry infinito. */
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void markFailed(UUID id, String sanitizedError, Instant now) {
        EmailOutbox row = outbox.findById(id).orElse(null);
        if (row == null) {
            return;
        }
        row.setStatus(EmailOutboxStatus.FAILED);
        row.setLockedAt(null);
        row.setLastError(sanitizedError);
        outbox.save(row);
    }

    // ------------------------------------------------------------------

    private void markFailedInPlace(EmailOutbox row, String sanitizedError, Instant now) {
        row.setStatus(EmailOutboxStatus.FAILED);
        row.setLockedAt(null);
        row.setLastError(sanitizedError);
        outbox.save(row);
    }

    private static long backoff(long baseMs, int attempts) {
        long shift = Math.min(20, Math.max(0, attempts - 1));
        long base = Math.max(1, baseMs);
        // cresce 2^(attempts-1), com teto para evitar overflow
        long multiplier = 1L << shift;
        long value = base * multiplier;
        return value < 0 ? Long.MAX_VALUE : value;
    }

    private void restoreContext(UserContext.Snapshot previous) {
        context.clear();
        context.setUser(previous.userId() == null || previous.userId().isEmpty()
                        ? null : UUID.fromString(previous.userId()),
                previous.role());
        context.setAuthEmail(previous.authEmail());
        context.setRefreshHash(previous.refreshHash());
        context.setEmailTokenHash(previous.emailTokenHash());
        context.setFlow(previous.flow());
        context.setSeed(previous.seed());
        // fora de transação ativa neste ponto; nada a reaplicar
    }
}
