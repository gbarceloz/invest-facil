package com.investfacil.api.auth;

import com.investfacil.api.common.web.RateLimitKeys;
import com.investfacil.api.common.web.RateLimitStore;
import com.investfacil.api.config.AppProperties;
import org.springframework.stereotype.Service;

import java.time.Duration;

/**
 * SEC-001-01 — throttle de login por PAR (conta+IP) e por CONTA, com janelas
 * e backoff progressivo, sobre o mesmo {@link RateLimitStore} de SEC-001-07.
 *
 * <h2>Garantias</h2>
 * <ul>
 *   <li>Proteção contra força bruta SEM permitir que terceiros bloqueiem a
 *       conta: o bloqueio temporário é sempre do par (conta+IP) ou do IP,
 *       nunca um lockout global da conta; outro IP com senha correta continua
 *       entrando.</li>
 *   <li>Nunca chama {@code registerFailedLogin} nem seta {@code lockedUntil};
 *       nada aqui bloqueia a conta. Auditoria ({@code LOGIN_THROTTLED}) é
 *       responsabilidade do chamador.</li>
 *   <li>Sem PII em claro no store: chaves usam HMAC-SHA256
 *       ({@link RateLimitKeys#hash}) do e-mail normalizado e do IP; nada é
 *       logado.</li>
 *   <li>TTL automático pela janela do store; sucesso zera os contadores.</li>
 * </ul>
 *
 * <h2>Chaves</h2>
 * {@code <prefix>:login:pair:<hmac(email)>:<hmac(ip)>},
 * {@code <prefix>:login:acct:<hmac(email)>},
 * {@code <prefix>:login:blocked:<hmac(email)>:<hmac(ip)>},
 * {@code <prefix>:login:offense:<hmac(email)>:<hmac(ip)>}.
 *
 * <h2>Backoff progressivo</h2>
 * Ao atingir {@code pairFailureThreshold} falhas na janela, o par recebe um
 * bloqueio temporário cuja duração é {@code blockBase * 2^(ofensas-1)},
 * limitado a {@code blockMax}; as ofensas se acumulam por
 * {@code offenseWindow} e são zeradas no sucesso. Não conta tentativas feitas
 * durante o bloqueio (não estende o bloqueio por martelar).
 */
@Service
public class LoginThrottleService {

    /** Evento de auditoria registrado na auditoria interna (sem e-mail/senha). */
    public static final String EVENT_LOGIN_THROTTLED = "LOGIN_THROTTLED";

    private final RateLimitStore store;
    private final boolean enabled;
    private final String keyPrefix;
    private final String hmacKey;
    private final int pairFailureThreshold;
    private final Duration pairWindow;
    private final int accountFailureThreshold;
    private final Duration accountWindow;
    private final long blockBaseMillis;
    private final long blockMaxMillis;
    private final Duration offenseWindow;

    public LoginThrottleService(RateLimitStore store, AppProperties properties) {
        AppProperties.RateLimit rl = properties.getRateLimit();
        AppProperties.LoginThrottle lt = properties.getAuth().getLoginThrottle();
        this.store = store;
        this.enabled = lt.isEnabled();
        String prefix = rl.getKeyPrefix() == null || rl.getKeyPrefix().isBlank() ? "rl" : rl.getKeyPrefix();
        this.keyPrefix = prefix + ":login";
        this.hmacKey = rl.getHmacKey() == null ? "" : rl.getHmacKey();
        this.pairFailureThreshold = Math.max(1, lt.getPairFailureThreshold());
        this.pairWindow = Duration.ofMinutes(Math.max(1, lt.getPairWindowMinutes()));
        this.accountFailureThreshold = Math.max(1, lt.getAccountFailureThreshold());
        this.accountWindow = Duration.ofMinutes(Math.max(1, lt.getAccountWindowMinutes()));
        this.blockBaseMillis = Math.max(1L, lt.getBlockBaseSeconds()) * 1000L;
        this.blockMaxMillis = Math.max(this.blockBaseMillis, Math.max(1L, lt.getBlockMaxSeconds()) * 1000L);
        this.offenseWindow = Duration.ofMinutes(Math.max(1, lt.getOffenseWindowMinutes()));
    }

    /** Estado de throttle antes da verificação de senha. */
    public record ThrottleStatus(boolean blocked, long retryAfterSeconds) {
        static final ThrottleStatus ALLOWED = new ThrottleStatus(false, 0);
    }

    /** Resultado de registrar uma falha. */
    public record FailureOutcome(long pairFailures, long accountFailures,
                                 boolean pairBlocked, boolean accountThresholdReached,
                                 long retryAfterSeconds) {
    }

    /**
     * Verifica (SEM consumir) se o par está em bloqueio temporário.
     * Chamado ANTES de verificar a senha. Não revela se a conta existe.
     */
    public ThrottleStatus checkBeforeAttempt(String email, String ip) {
        if (!enabled) {
            return ThrottleStatus.ALLOWED;
        }
        long now = System.currentTimeMillis();
        String emailHash = emailHash(email);
        String ipHash = ipHash(ip);

        RateLimitStore.RateLimitResult blocked = safePeek(blockedKey(emailHash, ipHash));
        if (blocked.count() >= 1 && blocked.resetAtEpochMillis() > now) {
            return new ThrottleStatus(true, retryAfterSeconds(blocked.resetAtEpochMillis(), now));
        }
        // Defesa em profundidade: par no limiar dentro da janela também conta como bloqueado.
        RateLimitStore.RateLimitResult pair = safePeek(pairKey(emailHash, ipHash));
        if (pair.count() >= pairFailureThreshold && pair.resetAtEpochMillis() > now) {
            return new ThrottleStatus(true, retryAfterSeconds(pair.resetAtEpochMillis(), now));
        }
        return ThrottleStatus.ALLOWED;
    }

    /**
     * Registra uma falha de credencial. Incrementa o par e a conta; ao atingir
     * o limiar do par, converte em bloqueio temporário do PAR com backoff
     * progressivo (reseta o contador da janela do par). A conta é contada e
     * sinalizada, mas NÃO é bloqueada.
     */
    public FailureOutcome recordFailure(String email, String ip) {
        if (!enabled) {
            return new FailureOutcome(0, 0, false, false, 0);
        }
        long now = System.currentTimeMillis();
        String emailHash = emailHash(email);
        String ipHash = ipHash(ip);

        RateLimitStore.RateLimitResult pair =
                safeIncrement(pairKey(emailHash, ipHash), pairWindow, pairFailureThreshold);
        RateLimitStore.RateLimitResult account =
                safeIncrement(accountKey(emailHash), accountWindow, accountFailureThreshold);

        long pairFailures = pair.count();
        long accountFailures = account.count();
        boolean pairBlocked = false;
        long retryAfterSeconds = 0;

        boolean accountThresholdReached = accountFailures >= accountFailureThreshold;
        if (pairFailures >= pairFailureThreshold) {
            long offense = safeIncrement(offenseKey(emailHash, ipHash), offenseWindow, Integer.MAX_VALUE).count();
            long blockMillis = blockMillisForOffense(offense, blockBaseMillis, blockMaxMillis);
            // SEC-001-01: throttle por CONTA escala o backoff (nunca bloqueia a conta inteira;
            // não gera 429 próprio; outro IP não-bloqueado com senha correta continua entrando).
            if (accountThresholdReached) {
                blockMillis = Math.min(blockMaxMillis, blockMillis * 2L);
            }
            // reseta o contador da janela do par; o bloqueio explícito governa
            safeReset(pairKey(emailHash, ipHash));
            safeReset(blockedKey(emailHash, ipHash));
            safeIncrement(blockedKey(emailHash, ipHash), Duration.ofMillis(blockMillis), 1);
            pairBlocked = true;
            retryAfterSeconds = retryAfterSeconds(now + blockMillis, now);
        }

        return new FailureOutcome(pairFailures, accountFailures, pairBlocked,
                accountThresholdReached, retryAfterSeconds);
    }

    /** Sucesso zera contadores do par, bloqueio, ofensas e contagem da conta. */
    public void recordSuccess(String email, String ip) {
        if (!enabled) {
            return;
        }
        String emailHash = emailHash(email);
        String ipHash = ipHash(ip);
        safeReset(pairKey(emailHash, ipHash));
        safeReset(blockedKey(emailHash, ipHash));
        safeReset(offenseKey(emailHash, ipHash));
        safeReset(accountKey(emailHash));
    }

    /**
     * Backoff progressivo: {@code base * 2^(offense-1)}, limitado a {@code max}.
     * {@code offense} começa em 1. Puro e testável.
     */
    public static long blockMillisForOffense(long offense, long baseMillis, long maxMillis) {
        long base = Math.max(1L, baseMillis);
        long max = Math.max(base, maxMillis);
        long n = Math.max(1L, offense);
        int shift = (int) Math.min(n - 1, 30L);
        long scaled;
        try {
            scaled = Math.multiplyExact(base, 1L << shift);
        } catch (ArithmeticException ex) {
            scaled = Long.MAX_VALUE;
        }
        return Math.max(1L, Math.min(max, scaled));
    }

    public int getPairFailureThreshold() {
        return pairFailureThreshold;
    }

    public int getAccountFailureThreshold() {
        return accountFailureThreshold;
    }

    public boolean isEnabled() {
        return enabled;
    }

    // ------------------------------------------------------------------
    // internos
    // ------------------------------------------------------------------

    private static long retryAfterSeconds(long resetAtEpochMillis, long now) {
        return Math.max(1L, (resetAtEpochMillis - now + 999L) / 1000L);
    }

    private String emailHash(String email) {
        return RateLimitKeys.hash(email == null ? "" : email, hmacKey);
    }

    private String ipHash(String ip) {
        return RateLimitKeys.hash(ip == null ? "" : ip, hmacKey);
    }

    private String pairKey(String emailHash, String ipHash) {
        return keyPrefix + ":pair:" + emailHash + ":" + ipHash;
    }

    private String accountKey(String emailHash) {
        return keyPrefix + ":acct:" + emailHash;
    }

    private String blockedKey(String emailHash, String ipHash) {
        return keyPrefix + ":blocked:" + emailHash + ":" + ipHash;
    }

    private String offenseKey(String emailHash, String ipHash) {
        return keyPrefix + ":offense:" + emailHash + ":" + ipHash;
    }

    private RateLimitStore.RateLimitResult safePeek(String key) {
        try {
            RateLimitStore.RateLimitResult r = store.peek(key);
            return r == null ? new RateLimitStore.RateLimitResult(0, 0) : r;
        } catch (RuntimeException ex) {
            // Degradação segura: store indisponível não derruba o login.
            return new RateLimitStore.RateLimitResult(0, 0);
        }
    }

    private RateLimitStore.RateLimitResult safeIncrement(String key, Duration window, int limit) {
        try {
            RateLimitStore.RateLimitResult r = store.incrementAndGet(key, window, limit);
            return r == null ? new RateLimitStore.RateLimitResult(0, 0) : r;
        } catch (RuntimeException ex) {
            return new RateLimitStore.RateLimitResult(0, 0);
        }
    }

    private void safeReset(String key) {
        try {
            store.reset(key);
        } catch (RuntimeException ex) {
            // Degradação segura.
        }
    }
}
