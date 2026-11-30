package com.investfacil.api.auth;

/** Estados da transactional outbox de e-mail (SEC-001-19). */
public enum EmailOutboxStatus {
    /** Aguardando envio; elegível quando next_attempt_at <= now. */
    PENDING,
    /** Reivindicado por um worker (claim FOR UPDATE SKIP LOCKED); recuperável se órfão. */
    SENDING,
    /** Enviado com sucesso pelo provedor. */
    SENT,
    /** Falha definitiva após max_attempts; não reenviado automaticamente. */
    FAILED
}
