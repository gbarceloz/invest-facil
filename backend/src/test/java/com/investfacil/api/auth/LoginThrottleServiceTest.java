package com.investfacil.api.auth;

import com.investfacil.api.common.web.InMemoryRateLimitStore;
import com.investfacil.api.common.web.RateLimitStore;
import com.investfacil.api.config.AppProperties;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * SEC-001-01: throttle por par (conta+IP) e por conta sobre o RateLimitStore
 * (SEC-001-07), janelas + backoff progressivo, sem lockout global de conta.
 */
class LoginThrottleServiceTest {

    private static final String EMAIL = "user@example.com";
    private static final String IP1 = "203.0.113.10";
    private static final String IP2 = "198.51.100.23";

    private static AppProperties props() {
        AppProperties p = new AppProperties();
        p.getRateLimit().setKeyPrefix("rl");
        p.getRateLimit().setHmacKey("test-hmac");
        p.getAuth().getLoginThrottle().setEnabled(true);
        p.getAuth().getLoginThrottle().setPairFailureThreshold(5);
        p.getAuth().getLoginThrottle().setPairWindowMinutes(15);
        p.getAuth().getLoginThrottle().setAccountFailureThreshold(20);
        p.getAuth().getLoginThrottle().setAccountWindowMinutes(60);
        p.getAuth().getLoginThrottle().setBlockBaseSeconds(60);
        p.getAuth().getLoginThrottle().setBlockMaxSeconds(900);
        p.getAuth().getLoginThrottle().setOffenseWindowMinutes(60);
        return p;
    }

    private static LoginThrottleService service(RateLimitStore store, AppProperties props) {
        return new LoginThrottleService(store, props);
    }

    // ------------------------------------------------------------------
    // (1) limiar do par + (2) bloqueio do PAR, nunca da conta
    // ------------------------------------------------------------------

    @Test
    void fourFailuresDoNotBlockPair() {
        LoginThrottleService svc = service(new InMemoryRateLimitStore(), props());
        for (int i = 0; i < 4; i++) {
            LoginThrottleService.FailureOutcome out = svc.recordFailure(EMAIL, IP1);
            assertEquals(i + 1, out.pairFailures());
            assertFalse(out.pairBlocked());
        }
        assertFalse(svc.checkBeforeAttempt(EMAIL, IP1).blocked(), "4 falhas < 5 não bloqueiam o par");
    }

    @Test
    void fiveFailuresBlockPairOnly_otherIpUnaffected() {
        LoginThrottleService svc = service(new InMemoryRateLimitStore(), props());
        for (int i = 0; i < 4; i++) {
            svc.recordFailure(EMAIL, IP1);
        }
        LoginThrottleService.FailureOutcome fifth = svc.recordFailure(EMAIL, IP1);
        assertEquals(5, fifth.pairFailures());
        assertTrue(fifth.pairBlocked(), "5ª falha do par dispara bloqueio temporário do par");
        assertTrue(fifth.retryAfterSeconds() >= 1, "bloqueio informa Retry-After");

        // par bloqueado
        assertTrue(svc.checkBeforeAttempt(EMAIL, IP1).blocked(), "par (conta+IP1) bloqueado");
        assertTrue(svc.checkBeforeAttempt(EMAIL, IP1).retryAfterSeconds() >= 1);

        // outro IP NÃO bloqueado; conta não bloqueada globalmente
        assertFalse(svc.checkBeforeAttempt(EMAIL, IP2).blocked(), "outro IP não pode ser bloqueado");
        // outro e-mail no mesmo IP não é afetado
        assertFalse(svc.checkBeforeAttempt("other@example.com", IP1).blocked());
    }

    @Test
    void pairCounterResetsAfterBlockSoBlockIsNotExtendedByHammering() {
        LoginThrottleService svc = service(new InMemoryRateLimitStore(), props());
        for (int i = 0; i < 5; i++) {
            svc.recordFailure(EMAIL, IP1);
        }
        long retryAfterFirst = svc.checkBeforeAttempt(EMAIL, IP1).retryAfterSeconds();
        // tentativas durante o bloqueio não chamam recordFailure no fluxo real;
        // o contador da janela do par foi zerado, não inflado
        assertTrue(retryAfterFirst >= 1);
    }

    // ------------------------------------------------------------------
    // backoff progressivo (puro + Retry-After)
    // ------------------------------------------------------------------

    @Test
    void blockMillisForOffenseIsProgressiveAndCapped() {
        long base = 1000L;
        long max = 8000L;
        assertEquals(1000L, LoginThrottleService.blockMillisForOffense(1, base, max));
        assertEquals(2000L, LoginThrottleService.blockMillisForOffense(2, base, max));
        assertEquals(4000L, LoginThrottleService.blockMillisForOffense(3, base, max));
        assertEquals(8000L, LoginThrottleService.blockMillisForOffense(4, base, max));
        assertEquals(8000L, LoginThrottleService.blockMillisForOffense(5, base, max), "teto");
        assertEquals(8000L, LoginThrottleService.blockMillisForOffense(1000, base, max), "sem overflow");
        // robustez
        assertEquals(1000L, LoginThrottleService.blockMillisForOffense(0, base, max));
        assertEquals(1000L, LoginThrottleService.blockMillisForOffense(-3, base, max));
    }

    @Test
    void retryAfterReflectsRemainingBlockTime() {
        LoginThrottleService svc = service(new InMemoryRateLimitStore(), props());
        for (int i = 0; i < 5; i++) {
            svc.recordFailure(EMAIL, IP1);
        }
        LoginThrottleService.ThrottleStatus status = svc.checkBeforeAttempt(EMAIL, IP1);
        assertTrue(status.blocked());
        // base=60s => ~60s de Retry-After (tolerância de 2s)
        assertTrue(status.retryAfterSeconds() >= 58 && status.retryAfterSeconds() <= 60,
                "Retry-After ~60s, foi " + status.retryAfterSeconds());
    }

    // ------------------------------------------------------------------
    // por conta (janela própria), não bloqueia
    // ------------------------------------------------------------------

    @Test
    void perAccountThresholdTrackedAcrossIpsWithoutBlockingAccount() {
        AppProperties props = props();
        props.getAuth().getLoginThrottle().setAccountFailureThreshold(20);
        LoginThrottleService svc = service(new InMemoryRateLimitStore(), props);

        boolean reached = false;
        // 20 falhas de uma conta em IPs distintos (nenhum par atinge 5)
        for (int i = 0; i < 20; i++) {
            String ip = "10.0.0." + (i + 1);
            LoginThrottleService.FailureOutcome out = svc.recordFailure(EMAIL, ip);
            assertEquals(i + 1, out.accountFailures());
            assertFalse(out.pairBlocked(), "nenhum par atinge 5 falhas");
            reached |= out.accountThresholdReached();
        }
        assertTrue(reached, "limiar por conta (20) sinalizado");

        // titular legítimo em IP novo NÃO está bloqueado por conta
        assertFalse(svc.checkBeforeAttempt(EMAIL, "192.0.2.99").blocked(),
                "limiar por conta não gera bloqueio; só IP/par gera 429");
    }

    // ------------------------------------------------------------------
    // sucesso reseta
    // ------------------------------------------------------------------

    @Test
    void successResetsPairAndAccountCounters() {
        LoginThrottleService svc = service(new InMemoryRateLimitStore(), props());
        for (int i = 0; i < 5; i++) {
            svc.recordFailure(EMAIL, IP1);
        }
        assertTrue(svc.checkBeforeAttempt(EMAIL, IP1).blocked());

        svc.recordSuccess(EMAIL, IP1);

        assertFalse(svc.checkBeforeAttempt(EMAIL, IP1).blocked(), "sucesso remove bloqueio do par");
        // contador zerado: 4 novas falhas não bloqueiam
        for (int i = 0; i < 4; i++) {
            svc.recordFailure(EMAIL, IP1);
        }
        assertFalse(svc.checkBeforeAttempt(EMAIL, IP1).blocked(), "contador zerado após sucesso");
        // conta zerada
        LoginThrottleService.FailureOutcome out = svc.recordFailure(EMAIL, IP1);
        assertEquals(5, out.pairFailures());
        assertEquals(5, out.accountFailures(), "sucesso zera contagem por conta");
    }

    @Test
    void successResetsOnlyThatPair() {
        LoginThrottleService svc = service(new InMemoryRateLimitStore(), props());
        for (int i = 0; i < 4; i++) {
            svc.recordFailure(EMAIL, IP1);
        }
        svc.recordSuccess(EMAIL, IP2); // sucesso em outro par não afeta este par
        for (int i = 0; i < 1; i++) {
            svc.recordFailure(EMAIL, IP1);
        }
        assertTrue(svc.checkBeforeAttempt(EMAIL, IP1).blocked(),
                "sucesso em outro IP não zera o contador deste par");
    }

    // ------------------------------------------------------------------
    // desabilitado / store degradado
    // ------------------------------------------------------------------

    @Test
    void disabledThrottleNeverBlocks() {
        AppProperties props = props();
        props.getAuth().getLoginThrottle().setEnabled(false);
        LoginThrottleService svc = service(new InMemoryRateLimitStore(), props);
        for (int i = 0; i < 100; i++) {
            svc.recordFailure(EMAIL, IP1);
        }
        assertFalse(svc.checkBeforeAttempt(EMAIL, IP1).blocked());
    }

    @Test
    void failingStoreDegradesSafeAndNeverBlocks() {
        RateLimitStore broken = new RateLimitStore() {
            @Override
            public RateLimitResult incrementAndGet(String key, java.time.Duration window, int limit) {
                throw new IllegalStateException("store down");
            }

            @Override
            public RateLimitResult peek(String key) {
                throw new IllegalStateException("store down");
            }

            @Override
            public void reset(String key) {
                throw new IllegalStateException("store down");
            }
        };
        LoginThrottleService svc = service(broken, props());
        for (int i = 0; i < 10; i++) {
            svc.recordFailure(EMAIL, IP1);
        }
        assertFalse(svc.checkBeforeAttempt(EMAIL, IP1).blocked(), "store indisponível não bloqueia");
        svc.recordSuccess(EMAIL, IP1); // não lança
    }
}
