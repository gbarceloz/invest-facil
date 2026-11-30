package com.investfacil.api.common.error;

import org.springframework.http.HttpStatus;

/**
 * SEC-001-01: throttle de IP/par no login (não é lockout de conta).
 *
 * HTTP 429 com {@code Retry-After}. Mensagem genérica: nunca revela se o
 * e-mail existe, se a conta está bloqueada ou se a senha está errada.
 * Nunca usa 423 ACCOUNT_LOCKED.
 */
public class LoginThrottledException extends BusinessException {

    /** Código estável, igual ao do rate limit genérico (RateLimitFilter). */
    public static final String CODE = "RATE_LIMITED";

    /** Mensagem genérica; sem detalhe de conta/throttle. */
    public static final String MESSAGE = "Muitas tentativas. Aguarde alguns instantes e tente novamente.";

    private final long retryAfterSeconds;

    public LoginThrottledException(long retryAfterSeconds) {
        super(HttpStatus.TOO_MANY_REQUESTS, CODE, MESSAGE);
        this.retryAfterSeconds = Math.max(1, retryAfterSeconds);
    }

    /** Segundos para o cabeçalho {@code Retry-After} (mínimo 1). */
    public long getRetryAfterSeconds() {
        return retryAfterSeconds;
    }
}
