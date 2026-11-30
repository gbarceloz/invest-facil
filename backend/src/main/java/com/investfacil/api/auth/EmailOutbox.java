package com.investfacil.api.auth;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;
import java.util.UUID;

/**
 * Linha da transactional outbox persistente de e-mail (SEC-001-19, V16).
 *
 * <p>NÃO armazena token cru nem PII além da referência ao {@code email_tokens}
 * (o worker regenera o link no momento do envio). {@code lastError} é
 * sanitizado. Enfileirada na MESMA transação da operação de negócio; provedor
 * de e-mail é chamado FORA de qualquer transação pelo worker.</p>
 */
@Entity
@Table(name = "email_outbox", schema = "investfacil")
@Getter
@Setter
@NoArgsConstructor
public class EmailOutbox {

    @Id
    private UUID id;

    @Column(name = "user_id", nullable = false)
    private UUID userId;

    /** Referência ao token em {@code email_tokens}; nunca o token cru. */
    @Column(name = "email_token_id")
    private UUID emailTokenId;

    @Enumerated(EnumType.STRING)
    @Column(name = "email_type", nullable = false, length = 32)
    private EmailTokenType emailType;

    /** Chave de idempotência/dedupe. */
    @Column(name = "dedupe_key", nullable = false, length = 200)
    private String dedupeKey;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private EmailOutboxStatus status = EmailOutboxStatus.PENDING;

    @Column(nullable = false)
    private int attempts = 0;

    @Column(name = "max_attempts", nullable = false)
    private int maxAttempts = 5;

    @Column(name = "next_attempt_at", nullable = false)
    private Instant nextAttemptAt;

    @Column(name = "locked_at")
    private Instant lockedAt;

    /** Erro sanitizado (sem token, sem PII), truncado. */
    @Column(name = "last_error", length = 300)
    private String lastError;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @Column(name = "sent_at")
    private Instant sentAt;

    @PrePersist
    void onCreate() {
        if (id == null) {
            id = UUID.randomUUID();
        }
        Instant now = Instant.now();
        if (createdAt == null) {
            createdAt = now;
        }
        if (nextAttemptAt == null) {
            nextAttemptAt = now;
        }
        updatedAt = now;
    }

    @PreUpdate
    void onUpdate() {
        updatedAt = Instant.now();
    }
}
