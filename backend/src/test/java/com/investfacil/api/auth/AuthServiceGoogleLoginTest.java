package com.investfacil.api.auth;

import com.investfacil.api.common.context.UserContext;
import com.investfacil.api.common.error.BusinessException;
import com.investfacil.api.common.security.JwtService;
import com.investfacil.api.common.security.SecretCipher;
import com.investfacil.api.common.security.TotpService;
import com.investfacil.api.config.AppProperties;
import com.investfacil.api.users.UserService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AuthServiceGoogleLoginTest {

    private static final String EMAIL = "semconta@example.com";

    @Mock
    private UserService users;
    @Mock
    private RefreshTokenRepository refreshTokens;
    @Mock
    private EmailTokenRepository emailTokens;
    @Mock
    private AuthAuditService audit;
    @Mock
    private JwtService jwt;
    @Mock
    private EmailOutboxService emailOutbox;
    @Mock
    private SecretCipher cipher;
    @Mock
    private TotpService totp;
    @Mock
    private AppProperties properties;
    @Mock
    private PasswordEncoder encoder;
    @Mock
    private UserContext context;
    @Mock
    private LoginThrottleService loginThrottle;

    private AuthService service;

    @BeforeEach
    void setUp() {
        service = new AuthService(users, refreshTokens, emailTokens, audit, jwt, emailOutbox,
                cipher, totp, properties, encoder, context, loginThrottle);
    }

    @Test
    void loginModeRejectsUnknownGoogleAccount() {
        when(users.findByEmail(EMAIL)).thenReturn(Optional.empty());

        BusinessException error = assertThrows(BusinessException.class,
                () -> service.googleLogin(
                        new GoogleTokenVerifier.GoogleUser("google-sub", EMAIL, "Sem Conta", null),
                        new AuthService.ClientContext("127.0.0.1", "JUnit"),
                        false));

        assertEquals(HttpStatus.NOT_FOUND, error.getStatus());
        assertEquals("ACCOUNT_NOT_FOUND", error.getCode());
        verify(users, never()).createGoogle(any(), any(), any(), any());
    }

    @Test
    void registerModeCreatesUnknownGoogleAccount() {
        when(users.findByEmail(EMAIL)).thenReturn(Optional.empty());
        when(users.createGoogle("Sem Conta", EMAIL, null, "google-sub"))
                .thenThrow(new IllegalStateException("account-created"));

        assertThrows(IllegalStateException.class,
                () -> service.googleLogin(
                        new GoogleTokenVerifier.GoogleUser("google-sub", EMAIL, "Sem Conta", null),
                        new AuthService.ClientContext("127.0.0.1", "JUnit"),
                        true));

        verify(users).createGoogle("Sem Conta", EMAIL, null, "google-sub");
    }
}
