package com.investfacil.api.auth;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

/** Persistência da transactional outbox de e-mail (SEC-001-19). */
public interface EmailOutboxRepository extends JpaRepository<EmailOutbox, UUID> {
}
