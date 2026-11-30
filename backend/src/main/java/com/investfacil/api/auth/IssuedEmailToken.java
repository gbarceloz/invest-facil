package com.investfacil.api.auth;

import java.util.UUID;

/**
 * Resultado de emitir um {@code email_tokens}. O token cru NUNCA é persistido
 * (só hash SHA-256 em {@code email_tokens}) nem enfileirado; a outbox guarda
 * apenas {@code tokenId}. {@code rawToken} só é usado para montar o link /
 * expor em dev quando {@code expose-dev-tokens} está ligado.
 */
public record IssuedEmailToken(String rawToken, UUID tokenId) {
}
