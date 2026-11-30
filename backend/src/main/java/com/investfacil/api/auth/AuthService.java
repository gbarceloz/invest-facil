package com.investfacil.api.auth;

import com.investfacil.api.common.error.BusinessException;
import com.investfacil.api.common.error.LoginThrottledException;
import com.investfacil.api.common.context.UserContext;
import com.investfacil.api.common.security.JwtService;
import com.investfacil.api.common.security.SecretCipher;
import com.investfacil.api.common.security.TokenHasher;
import com.investfacil.api.common.security.TotpService;
import com.investfacil.api.config.AppProperties;
import com.investfacil.api.users.Role;
import com.investfacil.api.users.User;
import com.investfacil.api.users.UserDtos;
import com.investfacil.api.users.UserService;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Service
public class AuthService {

    /** SEC-001-01: resposta genérica para credencial inválida/lockout; idêntica para e-mail inexistente. */
    public static final String GENERIC_INVALID_CREDENTIALS = "E-mail ou senha inválidos.";

    public record ClientContext(String ip, String userAgent) {
    }

    public record AuthResult(String accessToken, String refreshToken, long expiresIn,
                             UserDtos.UserView user, boolean mfaRequired, String challengeToken) {
    }

    public record RegistrationResult(String message, String devToken) {
    }

    private final UserService users;
    private final RefreshTokenRepository refreshTokens;
    private final EmailTokenRepository emailTokens;
    private final AuthAuditService audit;
    private final JwtService jwt;
    private final EmailOutboxService emailOutbox;
    private final SecretCipher cipher;
    private final TotpService totp;
    private final AppProperties properties;
    private final PasswordEncoder encoder;
    private final UserContext context;
    private final LoginThrottleService loginThrottle;
    private final String dummyHash;

    public AuthService(UserService users, RefreshTokenRepository refreshTokens,
                       EmailTokenRepository emailTokens, AuthAuditService audit,
                       JwtService jwt, EmailOutboxService emailOutbox, SecretCipher cipher,
                       TotpService totp, AppProperties properties, PasswordEncoder encoder,
                       UserContext context, LoginThrottleService loginThrottle) {
        this.users = users;
        this.refreshTokens = refreshTokens;
        this.emailTokens = emailTokens;
        this.audit = audit;
        this.jwt = jwt;
        this.emailOutbox = emailOutbox;
        this.cipher = cipher;
        this.totp = totp;
        this.properties = properties;
        this.encoder = encoder;
        this.context = context;
        this.loginThrottle = loginThrottle;
        this.dummyHash = encoder.encode(TokenHasher.randomToken());
    }

    // ------------------------------------------------------------------
    // Cadastro, login e tokens
    // ------------------------------------------------------------------

    @Transactional
    public RegistrationResult register(AuthDtos.RegisterRequest request, ClientContext context) {
        String normalized = UserService.normalize(request.email());
        if (users.existsByEmail(normalized)) {
            audit.record(null, "REGISTER", context.ip(), context.userAgent(), "duplicate-email");
            throw BusinessException.conflict(
                    "Não foi possível concluir o cadastro com estes dados.");
        }
        // A conta nasce não verificada e recebe o token oficial de confirmação.
        // O login continua liberado (decisão da V9) para não bloquear usuários
        // quando o provedor de e-mail não está configurado; a verificação é
        // registrada assim que o link oficial é aberto.
        User user = users.create(request.name(), normalized, request.password(), Role.USER, false);
        bindUser(user);
        IssuedEmailToken issued = issueEmailToken(user, EmailTokenType.EMAIL_VERIFY, Duration.ofHours(24));
        // SEC-001-19: enqueue na MESMA transação; NUNCA chama provedor aqui.
        emailOutbox.enqueue(user.getId(), EmailTokenType.EMAIL_VERIFY, issued.tokenId());
        audit.record(user.getId(), "REGISTER", context.ip(), context.userAgent(), "created");
        return new RegistrationResult(
                "Conta criada. Enviamos um link de confirmação para o seu e-mail.",
                properties.getAuth().isExposeDevTokens() ? issued.rawToken() : null);
    }

    public AuthResult login(AuthDtos.LoginRequest request, ClientContext context) {
        String ip = context == null ? null : context.ip();
        String userAgent = context == null ? null : context.userAgent();
        // SEC-001-01: mesma chave (conta normalizada) para e-mail inexistente/existente;
        // dummy hash mantém custo comparável; resposta externa idêntica.
        String normalizedEmail = UserService.normalize(request.email());

        // 1) Throttle ANTES da senha. 429 + Retry-After só para IP/par; nunca 423.
        //    Bloqueio temporário é do PAR (conta+IP), nunca da conta inteira.
        LoginThrottleService.ThrottleStatus throttle = loginThrottle.checkBeforeAttempt(normalizedEmail, ip);
        if (throttle.blocked()) {
            audit.record(null, LoginThrottleService.EVENT_LOGIN_THROTTLED, ip, userAgent, "pair-throttled");
            throw new LoginThrottledException(throttle.retryAfterSeconds());
        }

        User user = users.findByEmail(normalizedEmail).orElse(null);
        if (user == null) {
            // Mantém custo comparável ao de uma senha errada e a MESMA resposta
            // (401 genérico) de uma senha incorreta: sem enumeração de conta.
            encoder.matches(request.password(), dummyHash);
            registerThrottleFailure(normalizedEmail, ip, userAgent, null);
            audit.record(null, "LOGIN_FAIL", ip, userAgent, "unknown-email");
            throw BusinessException.unauthorized(GENERIC_INVALID_CREDENTIALS);
        }
        bindUser(user);
        // SEC-001-01: NÃO há lockout global de conta; não consulta lockedUntil;
        // NÃO chama registerFailedLogin/lockedUntil para bloquear.
        if (!users.matches(request.password(), user.getPasswordHash())) {
            registerThrottleFailure(normalizedEmail, ip, userAgent, user.getId());
            audit.record(user.getId(), "LOGIN_FAIL", ip, userAgent, "bad-password");
            throw BusinessException.unauthorized(GENERIC_INVALID_CREDENTIALS);
        }
        // Sucesso zera contadores do par (e da conta); mantém auditoria/limite.
        loginThrottle.recordSuccess(normalizedEmail, ip);
        if (user.isMfaEnabled()) {
            String challenge = jwt.createMfaChallenge(user.getId());
            audit.record(user.getId(), "LOGIN_MFA_CHALLENGE", ip, userAgent, "totp");
            return new AuthResult(null, null, 0, UserDtos.UserView.from(user), true, challenge);
        }
        AuthResult result = issueTokens(user, context, null);
        users.registerSuccessfulLogin(user.getId());
        audit.record(user.getId(), "LOGIN_OK", ip, userAgent, "password");
        return result;
    }

    /** Registra falha no throttle; audita LOGIN_THROTTLED quando dispara limiar (sem e-mail/senha). */
    private void registerThrottleFailure(String normalizedEmail, String ip, String userAgent,
                                         UUID userId) {
        LoginThrottleService.FailureOutcome outcome = loginThrottle.recordFailure(normalizedEmail, ip);
        if (outcome.pairBlocked()) {
            audit.record(userId, LoginThrottleService.EVENT_LOGIN_THROTTLED, ip, userAgent, "pair-throttled");
        }
        if (outcome.accountThresholdReached()) {
            audit.record(userId, LoginThrottleService.EVENT_LOGIN_THROTTLED, ip, userAgent, "account-threshold");
        }
    }

    /**
     * Login e cadastro com Google. O e-mail do ID token já vem verificado pelo
     * Google; a conta local só é criada quando o fluxo é explicitamente de
     * cadastro ({@code mode=register}). No login, conta inexistente é negada.
     */
    @Transactional
    public AuthResult googleLogin(GoogleTokenVerifier.GoogleUser google, ClientContext client,
                                  boolean registration) {
        String email = UserService.normalize(google.email());
        context.clear();
        context.setAuthEmail(email);
        context.setFlow(registration ? "REGISTER" : "LOGIN");
        context.applyToCurrentTransaction();

        User user = users.findByEmail(email).orElse(null);
        if (user == null) {
            if (!registration) {
                audit.record(null, "LOGIN_FAIL", client.ip(), client.userAgent(),
                        "unknown-google-email");
                throw BusinessException.accountNotFound(
                        "Não encontramos uma conta com este e-mail. Crie sua conta para continuar.");
            }
            user = users.createGoogle(google.name(), email, google.picture(), google.sub());
            bindUser(user);
            audit.record(user.getId(), "REGISTER", client.ip(), client.userAgent(), "google");
        } else {
            if (user.getGoogleSub() != null && !user.getGoogleSub().equals(google.sub())) {
                audit.record(user.getId(), "LOGIN_FAIL", client.ip(), client.userAgent(),
                        "google-sub-mismatch");
                throw BusinessException.conflict(
                        "Esta conta já está vinculada a outra identidade Google.");
            }
            bindUser(user);
            users.linkGoogle(user.getId(), google.sub(), google.picture());
        }

        bindUser(user);
        // SEC-001-01: sem lockout global de conta (não usa lockedUntil; nunca 423).
        AuthResult result = issueTokens(user, client, null);
        users.registerSuccessfulLogin(user.getId());
        audit.record(user.getId(), "LOGIN_OK", client.ip(), client.userAgent(), "google");
        return result;
    }

    public AuthResult verifyMfa(AuthDtos.MfaVerifyRequest request, ClientContext context) {
        UUID userId;
        try {
            Claims claims = jwt.parseMfaChallenge(request.challengeToken());
            userId = UUID.fromString(claims.getSubject());
        } catch (JwtException | IllegalArgumentException ex) {
            throw BusinessException.unauthorized("Desafio de MFA inválido ou expirado.");
        }
        bindUser(userId, null);
        User user = users.findById(userId)
                .orElseThrow(() -> BusinessException.unauthorized("Desafio de MFA inválido."));
        bindUser(user);
        // SEC-001-01: sem lockout global de conta no login (nunca 423 ACCOUNT_LOCKED).
        if (!user.isMfaEnabled() || user.getMfaSecret() == null) {
            throw BusinessException.unauthorized("MFA não está ativo para esta conta.");
        }
        String secret = cipher.decrypt(user.getMfaSecret());
        long matched = totp.matchedCounter(secret, request.code(), Instant.now());
        if (matched < 0) {
            audit.record(user.getId(), "LOGIN_FAIL", context.ip(), context.userAgent(), "bad-totp");
            throw BusinessException.unauthorized("Código inválido. Verifique o app autenticador.");
        }
        if (!users.consumeMfaCounter(user.getId(), matched)) {
            audit.record(user.getId(), "LOGIN_FAIL", context.ip(), context.userAgent(), "totp-replay");
            throw BusinessException.unauthorized("Código já utilizado. Aguarde o próximo código.");
        }
        AuthResult result = issueTokens(user, context, null);
        users.registerSuccessfulLogin(user.getId());
        audit.record(user.getId(), "LOGIN_OK", context.ip(), context.userAgent(), "totp");
        return result;
    }

    /**
     * Rotação de refresh com detecção de reuso. noRollbackFor garante que a
     * revogação da família seja persistida mesmo quando a requisição termina
     * em 401 (cenário de token reutilizado).
     */
    @Transactional(noRollbackFor = BusinessException.class)
    public AuthResult refresh(String rawToken, ClientContext context) {
        if (rawToken == null || rawToken.isBlank()) {
            throw BusinessException.unauthorized("Sessão não encontrada. Entre novamente.");
        }
        RefreshToken current = refreshTokens
                .findByTokenHashForUpdate(TokenHasher.sha256Hex(rawToken))
                .orElseThrow(() -> BusinessException.unauthorized("Sessão inválida. Entre novamente."));
        bindUser(current.getUserId(), null);

        Instant now = Instant.now();
        if (current.getRevokedAt() != null || current.getReplacedBy() != null) {
            refreshTokens.revokeFamily(current.getFamilyId(), now);
            audit.record(current.getUserId(), "REFRESH_REUSE_DETECTED",
                    context.ip(), context.userAgent(), "family-revoked");
            throw BusinessException.unauthorized(
                    "Sessão inválida por segurança. Entre novamente em todos os dispositivos.");
        }
        if (current.getExpiresAt().isBefore(now)) {
            current.setRevokedAt(now);
            refreshTokens.save(current);
            throw BusinessException.unauthorized("Sessão expirada. Entre novamente.");
        }
        User user = users.findById(current.getUserId())
                .orElseThrow(() -> BusinessException.unauthorized("Sessão inválida."));
        bindUser(user);
        // SEC-001-01: sem lockout global de conta; `lockedUntil` não bloqueia.

        AuthResult next = issueTokens(user, context, current.getFamilyId());
        RefreshToken stored = refreshTokens
                .findByTokenHash(TokenHasher.sha256Hex(next.refreshToken()))
                .orElseThrow(() -> new IllegalStateException("Refresh recém-criado não encontrado"));
        current.setRevokedAt(now);
        current.setReplacedBy(stored.getId());
        refreshTokens.save(current);
        audit.record(user.getId(), "REFRESH_ROTATED", context.ip(), context.userAgent(), "ok");
        return next;
    }

    @Transactional
    public void logout(String rawToken, UUID userId, ClientContext context) {
        if (rawToken != null && !rawToken.isBlank()) {
            refreshTokens.findByTokenHash(TokenHasher.sha256Hex(rawToken)).ifPresent(token -> {
                bindUser(token.getUserId(), null);
                refreshTokens.revokeFamily(token.getFamilyId(), Instant.now());
                audit.record(token.getUserId(), "LOGOUT",
                        context.ip(), context.userAgent(), "family-revoked");
            });
        }
    }

    // ------------------------------------------------------------------
    // Verificação de e-mail e recuperação de senha
    // ------------------------------------------------------------------

    @Transactional
    public void verifyEmail(String rawToken) {
        EmailToken token = emailTokens
                .findByTokenHashAndTypeForUpdate(TokenHasher.sha256Hex(rawToken),
                        EmailTokenType.EMAIL_VERIFY)
                .orElseThrow(() -> BusinessException.badRequest("TOKEN_INVALID",
                        "Link de verificação inválido."));
        bindUser(token.getUserId(), null);
        if (token.getUsedAt() != null) {
            throw BusinessException.badRequest("TOKEN_USED",
                    "Este link já foi utilizado. Você pode entrar na sua conta.");
        }
        if (token.getExpiresAt().isBefore(Instant.now())) {
            throw BusinessException.badRequest("TOKEN_EXPIRED",
                    "Link expirado. Solicite um novo e-mail de verificação.");
        }
        token.setUsedAt(Instant.now());
        emailTokens.save(token);
        users.markVerified(token.getUserId());
        emailTokens.invalidateUnused(token.getUserId(), EmailTokenType.EMAIL_VERIFY, Instant.now());
        audit.record(token.getUserId(), "EMAIL_VERIFIED", null, null, "ok");
    }

    @Transactional
    public void resendVerification(String emailAddress) {
        users.findByEmail(emailAddress).ifPresent(user -> {
            bindUser(user);
            if (user.isVerified()) {
                return;
            }
            Instant now = Instant.now();
            int cooldown = Math.max(0, properties.getAuth().getVerificationResendSeconds());
            EmailToken last = emailTokens
                    .findFirstByUserIdAndTypeOrderByCreatedAtDesc(user.getId(),
                            EmailTokenType.EMAIL_VERIFY)
                    .orElse(null);
            // Anti-abuso: não emite novo token/e-mail dentro do cooldown. A
            // resposta HTTP é a mesma (anti-enumeração).
            if (last != null && cooldown > 0
                    && last.getCreatedAt().plusSeconds(cooldown).isAfter(now)) {
                audit.record(user.getId(), "VERIFICATION_RESEND", null, null, "cooldown");
                return;
            }
            IssuedEmailToken issued = issueEmailToken(user, EmailTokenType.EMAIL_VERIFY, Duration.ofHours(24));
            // SEC-001-19: enqueue na MESMA transação; NUNCA chama provedor aqui.
            emailOutbox.enqueue(user.getId(), EmailTokenType.EMAIL_VERIFY, issued.tokenId());
            audit.record(user.getId(), "VERIFICATION_RESEND", null, null, "sent");
        });
    }

    @Transactional
    public void forgotPassword(String emailAddress) {
        users.findByEmail(emailAddress).ifPresent(user -> {
            bindUser(user);
            IssuedEmailToken issued = issueEmailToken(user, EmailTokenType.PASSWORD_RESET, Duration.ofHours(1));
            // SEC-001-19: enqueue na MESMA transação; NUNCA chama provedor aqui.
            emailOutbox.enqueue(user.getId(), EmailTokenType.PASSWORD_RESET, issued.tokenId());
            audit.record(user.getId(), "PASSWORD_RESET_REQUESTED", null, null, "email-sent");
        });
    }

    @Transactional
    public void resetPassword(String rawToken, String newPassword) {
        EmailToken token = emailTokens
                .findByTokenHashAndTypeForUpdate(TokenHasher.sha256Hex(rawToken),
                        EmailTokenType.PASSWORD_RESET)
                .orElseThrow(() -> BusinessException.badRequest("TOKEN_INVALID",
                        "Link de redefinição inválido."));
        bindUser(token.getUserId(), null);
        if (token.getUsedAt() != null) {
            throw BusinessException.badRequest("TOKEN_USED", "Este link já foi utilizado.");
        }
        if (token.getExpiresAt().isBefore(Instant.now())) {
            throw BusinessException.badRequest("TOKEN_EXPIRED",
                    "Link expirado. Solicite uma nova recuperação de senha.");
        }
        Instant now = Instant.now();
        token.setUsedAt(now);
        emailTokens.save(token);
        users.changePassword(token.getUserId(), newPassword);
        refreshTokens.revokeAllForUser(token.getUserId(), now);
        emailTokens.invalidateUnused(token.getUserId(), EmailTokenType.PASSWORD_RESET, now);
        audit.record(token.getUserId(), "PASSWORD_RESET", null, null, "completed");
    }

    @Transactional
    public void changePassword(UUID userId, String currentPassword, String newPassword,
                               ClientContext context) {
        bindUser(userId, null);
        User user = users.require(userId);
        if (!users.matches(currentPassword, user.getPasswordHash())) {
            throw BusinessException.badRequest("INVALID_PASSWORD", "Senha atual incorreta.");
        }
        users.changePassword(userId, newPassword);
        refreshTokens.revokeAllForUser(userId, Instant.now());
        audit.record(userId, "PASSWORD_CHANGED", context.ip(), context.userAgent(), "sessions-revoked");
    }

    // ------------------------------------------------------------------
    // MFA
    // ------------------------------------------------------------------

    @Transactional
    public AuthDtos.MfaSetupResponse setupMfa(UUID userId, String password) {
        bindUser(userId, null);
        User user = users.require(userId);
        if (!users.matches(password, user.getPasswordHash())) {
            throw BusinessException.badRequest("INVALID_PASSWORD",
                    "Senha incorreta. MFA não foi iniciado.");
        }
        if (user.isMfaEnabled()) {
            throw BusinessException.conflict("MFA já está ativo nesta conta.");
        }
        String secret = totp.generateSecret();
        users.setMfaSecret(userId, cipher.encrypt(secret));
        audit.record(userId, "MFA_SETUP", null, null, "secret-generated");
        return new AuthDtos.MfaSetupResponse(secret,
                totp.otpauthUri("Invest Fácil", user.getEmail(), secret));
    }

    @Transactional
    public void enableMfa(UUID userId, String code) {
        bindUser(userId, null);
        User user = users.require(userId);
        if (user.getMfaSecret() == null) {
            throw BusinessException.badRequest("MFA_NOT_SETUP", "Inicie a configuração do MFA primeiro.");
        }
        String secret = cipher.decrypt(user.getMfaSecret());
        long matched = totp.matchedCounter(secret, code, Instant.now());
        if (matched < 0) {
            throw BusinessException.badRequest("INVALID_TOTP", "Código inválido. Tente novamente.");
        }
        users.enableMfa(userId, matched);
        audit.record(userId, "MFA_ENABLED", null, null, "ok");
    }

    @Transactional
    public void disableMfa(UUID userId, String password, String code) {
        bindUser(userId, null);
        User user = users.require(userId);
        if (!users.matches(password, user.getPasswordHash())) {
            throw BusinessException.badRequest("INVALID_PASSWORD", "Senha incorreta.");
        }
        if (!user.isMfaEnabled() || user.getMfaSecret() == null) {
            throw BusinessException.badRequest("MFA_NOT_ENABLED", "MFA não está ativo.");
        }
        String secret = cipher.decrypt(user.getMfaSecret());
        long matched = totp.matchedCounter(secret, code, Instant.now());
        if (matched < 0) {
            throw BusinessException.badRequest("INVALID_TOTP", "Código inválido.");
        }
        if (!users.consumeMfaCounter(userId, matched)) {
            throw BusinessException.badRequest("INVALID_TOTP", "Código já utilizado.");
        }
        users.disableMfa(userId);
        audit.record(userId, "MFA_DISABLED", null, null, "ok");
    }

    // ------------------------------------------------------------------
    // Sessões
    // ------------------------------------------------------------------

    public List<AuthDtos.SessionView> sessions(UUID userId, String currentRawToken) {
        bindUser(userId, null);
        String currentHash = currentRawToken == null ? null : TokenHasher.sha256Hex(currentRawToken);
        return refreshTokens
                .findByUserIdAndRevokedAtIsNullAndExpiresAtAfterOrderByCreatedAtDesc(userId, Instant.now())
                .stream()
                .map(token -> new AuthDtos.SessionView(
                        token.getId(), token.getIp(), token.getUserAgent(),
                        token.getCreatedAt(), token.getExpiresAt(),
                        currentHash != null && currentHash.equals(token.getTokenHash())))
                .toList();
    }

    @Transactional
    public void revokeSession(UUID userId, UUID sessionId) {
        bindUser(userId, null);
        int changed = refreshTokens.revokeOne(userId, sessionId, Instant.now());
        if (changed == 0) {
            throw BusinessException.notFound("Sessão não encontrada.");
        }
        audit.record(userId, "SESSION_REVOKED", null, null, sessionId.toString());
    }

    @Transactional
    public void revokeAllSessions(UUID userId) {
        bindUser(userId, null);
        refreshTokens.revokeAllForUser(userId, Instant.now());
        audit.record(userId, "ALL_SESSIONS_REVOKED", null, null, "ok");
    }

    public UserDtos.UserView me(UUID userId) {
        bindUser(userId, null);
        return UserDtos.UserView.from(users.require(userId));
    }

    // ------------------------------------------------------------------
    // Internos
    // ------------------------------------------------------------------

    private AuthResult issueTokens(User user, ClientContext context, UUID familyId) {
        String raw = TokenHasher.randomToken();
        Instant now = Instant.now();
        RefreshToken token = new RefreshToken();
        token.setUserId(user.getId());
        token.setTokenHash(TokenHasher.sha256Hex(raw));
        token.setFamilyId(familyId != null ? familyId : UUID.randomUUID());
        token.setExpiresAt(now.plusSeconds(jwt.refreshSeconds()));
        token.setIp(truncate(context.ip(), 64));
        token.setUserAgent(truncate(context.userAgent(), 255));
        token.setCreatedAt(now);
        refreshTokens.save(token);
        String access = jwt.createAccessToken(user.getId(), user.getEmail(), user.getRole().name());
        return new AuthResult(access, raw, jwt.accessSeconds(), UserDtos.UserView.from(user), false, null);
    }

    private IssuedEmailToken issueEmailToken(User user, EmailTokenType type, Duration ttl) {
        Instant now = Instant.now();
        emailTokens.invalidateUnused(user.getId(), type, now);
        String raw = TokenHasher.randomToken();
        EmailToken token = new EmailToken();
        token.setUserId(user.getId());
        token.setType(type);
        token.setTokenHash(TokenHasher.sha256Hex(raw));
        token.setExpiresAt(now.plus(ttl));
        EmailToken saved = emailTokens.save(token);
        // token cru NÃO é persistido; só hash SHA-256; outbox guarda tokenId.
        return new IssuedEmailToken(raw, saved.getId());
    }

    private static String truncate(String value, int max) {
        if (value == null) {
            return null;
        }
        return value.length() <= max ? value : value.substring(0, max);
    }

    private void bindUser(User user) {
        if (user != null) {
            bindUser(user.getId(), user.getRole().name());
        }
    }

    private void bindUser(UUID userId, String role) {
        context.setUser(userId, role);
        context.applyToCurrentTransaction();
    }
}
