package com.investfacil.api.config;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

/**
 * Configuração da aplicação agrupada em um único bean tipado.
 * Todos os valores sensíveis vêm de variáveis de ambiente (nunca do repositório).
 */
@Component
@ConfigurationProperties(prefix = "app")
@Getter
@Setter
public class AppProperties {

    private Cors cors = new Cors();
    private Jwt jwt = new Jwt();
    private Auth auth = new Auth();
    private Mail mail = new Mail();
    private Supabase supabase = new Supabase();
    private Videos videos = new Videos();
    private Demo demo = new Demo();
    private Security security = new Security();
    private Seed seed = new Seed();
    private Google google = new Google();
    private Market market = new Market();
    private Bitcoin bitcoin = new Bitcoin();
    private RateLimit rateLimit = new RateLimit();
    private Quiz quiz = new Quiz();
    private Push push = new Push();

    @Getter
    @Setter
    public static class Cors {
        private String allowedOrigins = "";
    }

    @Getter
    @Setter
    public static class Jwt {
        private String secret = "";
        private String issuer = "investfacil-api";
        private long accessMinutes = 15;
        private long refreshDays = 30;
        private long mfaChallengeMinutes = 5;
    }

    @Getter
    @Setter
    public static class Auth {
        private String frontendBaseUrl = "http://localhost:3000";
        private String refreshCookieName = "if_refresh";
        private boolean cookieSecure = true;
        private String cookieSameSite = "Strict";
        private boolean exposeDevTokens = false;
        private int maxFailedAttempts = 5;
        private int lockMinutes = 15;
        private int bcryptCost = 10;
        /** Cooldown mínimo entre reenvios de verificação de e-mail. */
        private int verificationResendSeconds = 60;
        /** SEC-001-01: throttle de login por par (conta+IP) e por conta, com backoff progressivo. */
        private LoginThrottle loginThrottle = new LoginThrottle();
    }

    /**
     * SEC-001-01 — janelas e backoff progressivo do throttle de login.
     *
     * Os limites NÃO bloqueiam a conta permanentemente: o bloqueio temporário
     * é sempre do PAR (conta+IP) (ou do IP, no {@code RateLimitFilter});
     * outro IP com senha correta continua entrando. Nenhum valor aqui chama
     * {@code registerFailedLogin} nem seta {@code lockedUntil}.
     */
    @Getter
    @Setter
    public static class LoginThrottle {
        /** Liga o throttle de login (independente de app.rate-limit.enabled). */
        private boolean enabled = true;
        /** Falhas do par (conta+IP) na janela que disparam bloqueio temporário do par. */
        private int pairFailureThreshold = 5;
        /** Janela (min) de contagem de falhas do par. */
        private int pairWindowMinutes = 15;
        /** Falhas da conta (todos os IPs) na janela que disparam alerta/auditoria (não bloqueia). */
        private int accountFailureThreshold = 20;
        /** Janela (min) de contagem de falhas da conta. */
        private int accountWindowMinutes = 60;
        /** Backoff progressivo: duração base (s) do bloqueio do par; dobra a cada ofensa. */
        private int blockBaseSeconds = 60;
        /** Teto (s) do backoff progressivo do par. */
        private int blockMaxSeconds = 900;
        /** Janela (min) de retenção das ofensas do par para progressão; zerado no sucesso. */
        private int offenseWindowMinutes = 60;
    }

    @Getter
    @Setter
    public static class Mail {
        private boolean enabled = false;
        private String from = "Invest Fácil <nao-responda@investfacil.local>";
        private String resendApiKey = "";
        /** Timeout de conexão com o provedor de e-mail, em ms (SEC-001-19; default 2s). */
        private long connectTimeoutMs = 2000L;
        /** Timeout de leitura da resposta do provedor de e-mail, em ms (SEC-001-19; default 5s). */
        private long readTimeoutMs = 5000L;
        /** Transactional outbox persistente de e-mail (SEC-001-19 / V20). */
        private Outbox outbox = new Outbox();
    }

    @Getter
    @Setter
    public static class Outbox {
        /** Liga o worker persistente; só processa se mail.enabled=true. */
        private boolean enabled = true;
        /** Agenda o worker persistente (@Scheduled); desligar em testes. */
        private boolean schedulerEnabled = true;
        /** Intervalo de polling em ms. */
        private long pollMs = 1000L;
        /** Atraso inicial em ms. */
        private long initialDelayMs = 2000L;
        /** Máximo de linhas reivindicadas por ciclo (fila limitada). */
        private int batchSize = 25;
        /** Retry limitado: tentativas máximas por linha. */
        private int maxAttempts = 5;
        /** Backoff base em ms; cresce 2^(attempts-1). */
        private long backoffMs = 1000L;
        /** SENDING órfão é recuperado após este tempo sem lock, em ms. */
        private long sendingStaleMs = 120_000L;
        /** Executor limitado (ThreadPoolTaskExecutor). */
        private int executorCoreSize = 2;
        private int executorMaxSize = 4;
        private int executorQueueCapacity = 100;
    }

    @Getter
    @Setter
    public static class Supabase {
        private String url = "";
        private String serviceKey = "";
        private String bucket = "videos";
        private long signedUrlSeconds = 3600;
    }

    @Getter
    @Setter
    public static class Videos {
        private String demoUrl = "";
        /** Limite alinhado ao plano gratuito do Supabase Storage (50 MB). */
        private long maxUploadBytes = 52_428_800L;
        /** Registra o catálogo público do Módulo 01 em video_assets. */
        private boolean publicCatalogEnabled = true;
    }

    @Getter
    @Setter
    public static class Demo {
        private boolean enabled = false;
        private String email = "";
        private String password = "";
        private String name = "Marina Lima";
    }

    @Getter
    @Setter
    public static class Security {
        private boolean trustProxy = false;
        private String trustedProxies = "";
        private String mfaKey = "";
    }

    @Getter
    @Setter
    public static class Seed {
        private boolean content = true;
    }

    @Getter
    @Setter
    public static class Google {
        /** Client ID público do Google Identity Services; vazio desabilita o botão. */
        private String clientId = "";
    }

    @Getter
    @Setter
    public static class Market {
        private boolean enabled = true;
        private String baseUrl = "https://api.binance.com";
        private String fxUrl = "https://api.frankfurter.app/latest?from=USD&to=BRL";
        private long cacheSeconds = 30;
    }

    @Getter
    @Setter
    public static class Bitcoin {
        private boolean enabled = true;
        private String baseUrl = "https://api.coingecko.com/api/v3";
        private long cacheSeconds = 120;
    }

    @Getter
    @Setter
    public static class RateLimit {
        private boolean enabled = true;
        /** Store do rate limiter: `memory` (default, por instância) ou `redis` (compartilhado). */
        private String store = "memory";
        /** Prefixo das chaves no store compartilhado. */
        private String keyPrefix = "rl";
        /** Chave HMAC das chaves (hash do IP); vazio => SHA-256 simples. Nunca versionado. */
        private String hmacKey = "";
    }

    /**
     * Regras de quiz/gamificação aplicadas no servidor. Nenhum destes valores
     * é aceito do cliente.
     */
    @Getter
    @Setter
    public static class Quiz {
        /** Saldo inicial de fichas por usuário. */
        private int livesInitial = 3;
        /** Limiar de aprovação em percentual (default 67 = 2 de 3). */
        private int passThresholdPercent = 67;
        /** Timezone IANA padrão para cálculo de streak. */
        private String defaultTimezone = "America/Sao_Paulo";
    }

    @Getter
    @Setter
    public static class Push {
        private boolean enabled = true;
        private boolean expoEnabled = true;
        private String fcmProjectId = "";
        private String fcmServiceAccountJson = "";
        private long retryMs = 60_000L;
    }
}
