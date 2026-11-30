package com.investfacil.api.auth;

import com.investfacil.api.common.context.UserContext;
import com.investfacil.api.common.error.BusinessException;
import com.investfacil.api.common.error.LoginThrottledException;
import com.investfacil.api.common.security.JwtService;
import com.investfacil.api.common.security.SecretCipher;
import com.investfacil.api.common.security.TotpService;
import com.investfacil.api.config.AppProperties;
import com.investfacil.api.users.User;
import com.investfacil.api.users.UserService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

/**
 * SEC-001-01 no {@link AuthService.login}: throttle antes da senha; 401 genérico
 * idêntico para e-mail inexistente/senha errada; sem 423; NÃO chama
 * registerFailedLogin; auditoria LOGIN_THROTTLED sem PII.
 */
@ExtendWith(MockitoExtension.class)
class AuthServiceLoginThrottleTest {

    private static final String EMAIL = "user@example.com";
    private static final String PASSWORD = "Teste@123";
    private static final AuthService.ClientContext CTX = new AuthService.ClientContext("203.0.113.10", "JUnit");

    @Mock UserService users;
    @Mock RefreshTokenRepository refreshTokens;
    @Mock EmailTokenRepository emailTokens;
    @Mock AuthAuditService audit;
    @Mock JwtService jwt;
    @Mock EmailOutboxService emailOutbox;
    @Mock SecretCipher cipher;
    @Mock TotpService totp;
    @Mock AppProperties properties;
    @Mock PasswordEncoder encoder;
    @Mock UserContext context;
    @Mock LoginThrottleService loginThrottle;

    private AuthService service;

    @BeforeEach
    void setUp() {
        service = new AuthService(users, refreshTokens, emailTokens, audit, jwt, emailOutbox,
                cipher, totp, properties, encoder, context, loginThrottle);
    }

    private static AuthDtos.LoginRequest req(String email, String password) {
        return new AuthDtos.LoginRequest(email, password);
    }

    private static User user() {
        User u = new User();
        u.setId(UUID.randomUUID());
        u.setEmail(EMAIL);
        u.setName("Usuário");
        u.setPasswordHash("hash");
        u.setRole(com.investfacil.api.users.Role.USER);
        return u;
    }

    // ------------------------------------------------------------------
    // throttle antes da senha; 429; sem tocar conta
    // ------------------------------------------------------------------

    @Test
    void pairBlockedReturns429WithoutCheckingCredentialsOrAccount() {
        when(loginThrottle.checkBeforeAttempt(EMAIL, CTX.ip()))
                .thenReturn(new LoginThrottleService.ThrottleStatus(true, 60));

        LoginThrottledException ex = assertThrows(LoginThrottledException.class,
                () -> service.login(req(EMAIL, PASSWORD), CTX));

        assertEquals(HttpStatus.TOO_MANY_REQUESTS, ex.getStatus());
        assertEquals("RATE_LIMITED", ex.getCode());
        assertEquals(60, ex.getRetryAfterSeconds());
        assertEquals(LoginThrottledException.MESSAGE, ex.getMessage());
        // não 423
        assertNotEqualsLocked(ex);
        // não verifica senha nem carrega conta; não bloqueia conta
        verifyNoInteractions(users);
        verify(users, never()).registerFailedLogin(any());
        verify(loginThrottle, never()).recordFailure(anyString(), anyString());
        // auditoria LOGIN_THROTTLED sem e-mail
        verify(audit).record(isNull(), eq(LoginThrottleService.EVENT_LOGIN_THROTTLED),
                eq(CTX.ip()), eq(CTX.userAgent()), eq("pair-throttled"));
    }

    private static void assertNotEqualsLocked(BusinessException ex) {
        assertEquals(false, ex.getStatus() == HttpStatus.LOCKED);
        assertEquals(false, "ACCOUNT_LOCKED".equals(ex.getCode()));
    }

    // ------------------------------------------------------------------
    // enumeração indistinguível + sem 423 + sem registerFailedLogin
    // ------------------------------------------------------------------

    @Test
    void unknownEmailAndWrongPasswordProduceIdenticalGeneric401() {
        when(loginThrottle.checkBeforeAttempt(anyString(), any()))
                .thenReturn(LoginThrottleService.ThrottleStatus.ALLOWED);
        when(loginThrottle.recordFailure(anyString(), any()))
                .thenReturn(new LoginThrottleService.FailureOutcome(1, 1, false, false, 0));

        // e-mail inexistente
        when(users.findByEmail(EMAIL)).thenReturn(Optional.empty());
        when(encoder.matches(any(), any())).thenReturn(false);
        BusinessException unknown = assertThrows(BusinessException.class,
                () -> service.login(req(EMAIL, PASSWORD), CTX));

        // e-mail existente + senha errada
        when(users.findByEmail(EMAIL)).thenReturn(Optional.of(user()));
        when(users.matches(anyString(), anyString())).thenReturn(false);
        BusinessException wrongPassword = assertThrows(BusinessException.class,
                () -> service.login(req(EMAIL, PASSWORD), CTX));

        assertEquals(unknown.getStatus(), wrongPassword.getStatus());
        assertEquals(unknown.getCode(), wrongPassword.getCode());
        assertEquals(unknown.getMessage(), wrongPassword.getMessage());
        assertEquals(HttpStatus.UNAUTHORIZED, unknown.getStatus());
        assertEquals(AuthService.GENERIC_INVALID_CREDENTIALS, unknown.getMessage());
        assertNotEqualsLocked(unknown);
        assertNotEqualsLocked(wrongPassword);

        // NÃO chama registerFailedLogin/lockedUntil para bloquear a conta
        verify(users, never()).registerFailedLogin(any());
        // conta normalizada para e-mail inexistente tem o MESMO comportamento
        verify(loginThrottle, org.mockito.Mockito.times(2)).recordFailure(EMAIL, CTX.ip());
    }

    @Test
    void wrongPasswordIncrementsThrottleButNotAccountLockout() {
        when(loginThrottle.checkBeforeAttempt(EMAIL, CTX.ip()))
                .thenReturn(LoginThrottleService.ThrottleStatus.ALLOWED);
        when(users.findByEmail(EMAIL)).thenReturn(Optional.of(user()));
        when(users.matches(anyString(), anyString())).thenReturn(false);
        when(loginThrottle.recordFailure(EMAIL, CTX.ip()))
                .thenReturn(new LoginThrottleService.FailureOutcome(1, 1, false, false, 0));

        assertThrows(BusinessException.class, () -> service.login(req(EMAIL, PASSWORD), CTX));

        verify(loginThrottle).recordFailure(EMAIL, CTX.ip());
        verify(users, never()).registerFailedLogin(any()); // não bloqueia a conta
        verify(users, never()).registerSuccessfulLogin(any());
    }

    @Test
    void pairBlockedFailureIsAuditedAsLoginThrottled() {
        when(loginThrottle.checkBeforeAttempt(EMAIL, CTX.ip()))
                .thenReturn(LoginThrottleService.ThrottleStatus.ALLOWED);
        when(users.findByEmail(EMAIL)).thenReturn(Optional.of(user()));
        when(users.matches(anyString(), anyString())).thenReturn(false);
        when(loginThrottle.recordFailure(EMAIL, CTX.ip()))
                .thenReturn(new LoginThrottleService.FailureOutcome(5, 5, true, false, 60));

        assertThrows(BusinessException.class, () -> service.login(req(EMAIL, PASSWORD), CTX));

        verify(audit).record(any(), eq(LoginThrottleService.EVENT_LOGIN_THROTTLED),
                eq(CTX.ip()), eq(CTX.userAgent()), eq("pair-throttled"));
        // a falha de credencial continua 401 (o bloqueio vale para a PRÓXIMA tentativa)
        verify(users, never()).registerFailedLogin(any());
    }

    // ------------------------------------------------------------------
    // sucesso reseta
    // ------------------------------------------------------------------

    @Test
    void successResetsPairAndKeepsAuditing() {
        when(loginThrottle.checkBeforeAttempt(EMAIL, CTX.ip()))
                .thenReturn(LoginThrottleService.ThrottleStatus.ALLOWED);
        when(users.findByEmail(EMAIL)).thenReturn(Optional.of(user()));
        when(users.matches(anyString(), anyString())).thenReturn(true);

        service.login(req(EMAIL, PASSWORD), CTX);

        verify(loginThrottle).recordSuccess(EMAIL, CTX.ip());
        verify(loginThrottle, never()).recordFailure(anyString(), any());
        verify(users, never()).registerFailedLogin(any());
        verify(users).registerSuccessfulLogin(any());
        verify(audit).record(any(), eq("LOGIN_OK"), any(), any(), eq("password"));
    }
}
