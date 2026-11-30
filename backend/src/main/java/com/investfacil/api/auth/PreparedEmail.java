package com.investfacil.api.auth;

import java.util.UUID;

/**
 * E-mail pronto para envio ao provedor (SEC-001-19), montado pelo worker
 * FORA de transação de banco. NÃO é persistido nem logado.
 *
 * <p>{@code rawToken} é o token regenerado neste instante (o DB guarda só
 * hash SHA-256); o link é montado pela {@link EmailService}. {@code outboxId}
 * é referência interna; não é exposto ao provedor nem logado com PII.</p>
 */
public record PreparedEmail(UUID outboxId,
                            String toEmail,
                            String recipientName,
                            EmailTokenType type,
                            String rawToken) {
}
