package com.investfacil.api.auth;

import com.investfacil.api.common.security.TokenHasher;
import com.investfacil.api.config.AppProperties;
import com.investfacil.api.users.Role;
import com.investfacil.api.users.User;
import com.investfacil.api.users.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.support.TransactionTemplate;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import javax.sql.DataSource;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicInteger;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.reset;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;

/**
 * SEC-001-19 — Transactional Outbox persistente de e-mail, contra PostgreSQL
 * REAL (Testcontainers; nunca H2). Provedor de e-mail é mockado (nunca rede).
 *
 * <p>Cobre os cenários obrigatórios:
 * rollback não enfileira; commit enfileira; worker envia; falha do provedor
 * retenta; reinício preserva; duplicidade evitada; retry limitado/FAILED;
 * recuperação de SENDING órfão; provedor fora de transação.</p>
 */
@SpringBootTest
@Testcontainers(disabledWithoutDocker = true)
class EmailOutboxIntegrationTest {

    private static final String JWT_SECRET;

    static {
        byte[] secret = new byte[48];
        new SecureRandom().nextBytes(secret);
        JWT_SECRET = Base64.getEncoder().encodeToString(secret);
    }

    @Container
    @ServiceConnection
    static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:17-alpine");

    @DynamicPropertySource
    static void properties(DynamicPropertyRegistry registry) {
        registry.add("app.jwt.secret", () -> JWT_SECRET);
        registry.add("app.seed.content", () -> "false");
        registry.add("app.demo.enabled", () -> "false");
        registry.add("app.market.enabled", () -> "false");
        registry.add("app.push.enabled", () -> "false");
        registry.add("app.rate-limit.enabled", () -> "false");
        // outbox ligada; scheduler desligado (controle manual nos testes)
        registry.add("app.mail.enabled", () -> "true");
        registry.add("app.mail.resend-api-key", () -> "test-key-not-real");
        registry.add("app.mail.outbox.enabled", () -> "true");
        registry.add("app.mail.outbox.scheduler-enabled", () -> "false");
        registry.add("app.mail.outbox.backoff-ms", () -> "1");
        registry.add("app.mail.outbox.sending-stale-ms", () -> "1");
    }

    @Autowired
    EmailOutboxService outbox;

    @Autowired
    EmailOutboxStore store;

    @Autowired
    EmailOutboxRepository outboxRepo;

    @Autowired
    EmailTokenRepository emailTokens;

    @Autowired
    UserRepository users;

    @Autowired
    PlatformTransactionManager txManager;

    @Autowired
    DataSource dataSource;

    @Autowired
    AppProperties properties;

    @MockitoBean
    EmailService email;

    private JdbcTemplate jdbc;
    private TransactionTemplate tx;
    private User user;

    @BeforeEach
    void setUp() {
        jdbc = new JdbcTemplate(dataSource);
        tx = new TransactionTemplate(txManager);
        tx.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
        jdbc.execute("DELETE FROM investfacil.email_outbox");
        jdbc.execute("DELETE FROM investfacil.email_tokens");
        reset(email);
        user = newUser();
    }

    // ------------------------------------------------------------------
    // 1 + 2: rollback não enfileira; commit enfileira (MESMA transação)
    // ------------------------------------------------------------------

    @Test
    void rollbackNaoEnfileira() {
        UUID tokenId = tx.execute(status -> {
            UUID tid = createEmailToken(user, EmailTokenType.EMAIL_VERIFY);
            outbox.enqueue(user.getId(), EmailTokenType.EMAIL_VERIFY, tid);
            // força rollback da operação de negócio após enqueue
            status.setRollbackOnly();
            return tid;
        });

        assertEquals(0, countOutbox(), "rollback da operação => nenhuma linha na outbox");
        assertEquals(0, countTokensFor(user.getId()), "rollback também desfaz o email_token");
    }

    @Test
    void commitEnfileiraNaMesmaTransacao() {
        UUID tokenId = tx.execute(status -> {
            UUID tid = createEmailToken(user, EmailTokenType.EMAIL_VERIFY);
            outbox.enqueue(user.getId(), EmailTokenType.EMAIL_VERIFY, tid);
            return tid;
        });

        assertEquals(1, countOutbox(), "commit => uma linha PENDING na outbox");
        EmailOutbox row = outboxRepo.findAll().get(0);
        assertEquals(EmailOutboxStatus.PENDING, row.getStatus());
        assertEquals(user.getId(), row.getUserId());
        assertEquals(tokenId, row.getEmailTokenId());
        assertEquals(EmailTokenType.EMAIL_VERIFY, row.getEmailType());
        assertNotNull(row.getDedupeKey());
        // token cru NÃO é persistido
        assertFalse(row.getDedupeKey().contains(" "));
        // nenhum e-mail enviado dentro da transação
        verify(email, never()).send(any(PreparedEmail.class));
    }

    // ------------------------------------------------------------------
    // 3: worker envia
    // ------------------------------------------------------------------

    @Test
    void workerEnvia() {
        UUID tokenId = tx.execute(s -> {
            UUID tid = createEmailToken(user, EmailTokenType.EMAIL_VERIFY);
            outbox.enqueue(user.getId(), EmailTokenType.EMAIL_VERIFY, tid);
            return tid;
        });

        int processed = outbox.processOnceSynchronously();

        assertEquals(1, processed);
        verify(email, times(1)).send(any(PreparedEmail.class));
        EmailOutbox row = outboxRepo.findAll().get(0);
        assertEquals(EmailOutboxStatus.SENT, row.getStatus());
        assertNotNull(row.getSentAt());
        assertEquals(0, row.getAttempts() - 1, "uma tentativa consumida");

        // token cru não persistido; só hash regenerado em email_tokens
        EmailToken token = emailTokens.findById(tokenId).orElseThrow();
        assertEquals(64, token.getTokenHash().length());
    }

    // ------------------------------------------------------------------
    // 4: falha do provedor retenta (retry limitado + backoff)
    // ------------------------------------------------------------------

    @Test
    void falhaDoProvedorRetenta() throws InterruptedException {
        tx.execute(s -> {
            UUID tid = createEmailToken(user, EmailTokenType.PASSWORD_RESET);
            outbox.enqueue(user.getId(), EmailTokenType.PASSWORD_RESET, tid);
            return null;
        });

        doThrow(new EmailDeliveryException("provider-error"))
                .when(email).send(any(PreparedEmail.class));

        outbox.processOnceSynchronously(); // 1ª tentativa falha

        EmailOutbox afterFirst = outboxRepo.findAll().get(0);
        assertEquals(EmailOutboxStatus.PENDING, afterFirst.getStatus(), "volta a PENDING p/ retry");
        assertEquals(1, afterFirst.getAttempts());
        assertNotNull(afterFirst.getNextAttemptAt(), "backoff agenda próxima tentativa");
        assertTrue(afterFirst.getNextAttemptAt().isAfter(Instant.now().minusMillis(1000)));
        assertFalse(afterFirst.getLastError() != null && afterFirst.getLastError().contains("token"));

        // espera backoff e reprocessa com provedor saudável => SENT
        Thread.sleep(5);
        org.mockito.Mockito.doNothing().when(email).send(any(PreparedEmail.class));
        outbox.processOnceSynchronously();

        EmailOutbox afterSecond = outboxRepo.findAll().get(0);
        assertEquals(EmailOutboxStatus.SENT, afterSecond.getStatus());
        assertEquals(2, afterSecond.getAttempts());
    }

    @Test
    void retryLimitadoTerminaEmFailed() {
        tx.execute(s -> {
            UUID tid = createEmailToken(user, EmailTokenType.EMAIL_VERIFY);
            outbox.enqueue(user.getId(), EmailTokenType.EMAIL_VERIFY, tid);
            return null;
        });
        // retry limitado baixo
        EmailOutbox row = outboxRepo.findAll().get(0);
        row.setMaxAttempts(2);
        outboxRepo.save(row);

        doThrow(new EmailDeliveryException("provider-error")).when(email).send(any(PreparedEmail.class));

        // tentativa 1
        outbox.processOnceSynchronously();
        // aguarda backoff mínimo
        awaitNoNextAttempt();
        // tentativa 2 (maxAttempts=2)
        outbox.processOnceSynchronously();

        EmailOutbox end = outboxRepo.findAll().get(0);
        assertEquals(EmailOutboxStatus.FAILED, end.getStatus(), "esgota retry => FAILED");
        assertEquals(2, end.getAttempts());
    }

    // ------------------------------------------------------------------
    // 5: reinício preserva (persistência + recuperação de SENDING órfão)
    // ------------------------------------------------------------------

    @Test
    void reinicioPreserva() {
        tx.execute(s -> {
            UUID tid = createEmailToken(user, EmailTokenType.EMAIL_VERIFY);
            outbox.enqueue(user.getId(), EmailTokenType.EMAIL_VERIFY, tid);
            return null;
        });

        // "restart": novo worker sobre o mesmo banco; nada depende de memória
        assertEquals(1, countOutbox());
        assertEquals(EmailOutboxStatus.PENDING, outboxRepo.findAll().get(0).getStatus());

        // nova instância de serviço (estado 100% no DB) processa a linha persistida
        EmailOutboxService restarted = new EmailOutboxService(store, email, properties, new EmailOutboxSchema(jdbc), directExecutor());
        restarted.processOnceSynchronously();

        assertEquals(EmailOutboxStatus.SENT, outboxRepo.findAll().get(0).getStatus());
        verify(email, times(1)).send(any(PreparedEmail.class));
    }

    @Test
    void recuperaSendingOrfao() {
        UUID tokenId = tx.execute(s -> {
            UUID tid = createEmailToken(user, EmailTokenType.EMAIL_VERIFY);
            outbox.enqueue(user.getId(), EmailTokenType.EMAIL_VERIFY, tid);
            return tid;
        });
        // simula worker que reivindicou (SENDING) e caiu
        jdbc.update("UPDATE investfacil.email_outbox SET status='SENDING', locked_at = now() - interval '1 hour'");
        assertEquals(EmailOutboxStatus.SENDING, outboxRepo.findAll().get(0).getStatus());

        // novo worker reivindica SENDING órfão (sending-stale-ms=1)
        outbox.processOnceSynchronously();

        assertEquals(EmailOutboxStatus.SENT, outboxRepo.findAll().get(0).getStatus());
        verify(email, times(1)).send(any(PreparedEmail.class));
    }

    // ------------------------------------------------------------------
    // 6: duplicidade evitada (dedupe + claim atômico)
    // ------------------------------------------------------------------

    @Test
    void duplicidadeEvitada() {
        UUID tokenId = tx.execute(s -> {
            UUID tid = createEmailToken(user, EmailTokenType.EMAIL_VERIFY);
            // enqueue duas vezes com a mesma referência/chave
            outbox.enqueue(user.getId(), EmailTokenType.EMAIL_VERIFY, tid);
            outbox.enqueue(user.getId(), EmailTokenType.EMAIL_VERIFY, tid);
            return tid;
        });

        assertEquals(1, countOutbox(), "dedupe_key => uma única linha");

        int processed = outbox.processOnceSynchronously();
        assertEquals(1, processed, "reivindica uma vez");

        // segundo ciclo: nada a fazer; não reenvia
        int second = outbox.processOnceSynchronously();
        assertEquals(0, second);
        verify(email, times(1)).send(any(PreparedEmail.class));
    }

    @Test
    void claimConcorrenteNaoDuplica() throws InterruptedException {
        // várias linhas; claim concorrente não pode entregar a mesma linha a dois workers
        int n = 8;
        tx.execute(s -> {
            for (int i = 0; i < n; i++) {
                UUID tid = createEmailToken(user, EmailTokenType.EMAIL_VERIFY);
                outbox.enqueue(user.getId(), EmailTokenType.EMAIL_VERIFY, tid);
            }
            return null;
        });

        AtomicInteger totalClaimed = new AtomicInteger();
        Runnable worker = () -> {
            List<UUID> ids = store.claim(n, Instant.now(), Instant.now().minusSeconds(3600));
            totalClaimed.addAndGet(ids.size());
        };
        Thread t1 = new Thread(worker);
        Thread t2 = new Thread(worker);
        t1.start();
        t2.start();
        t1.join();
        t2.join();

        assertEquals(n, totalClaimed.get(), "SKIP LOCKED: cada linha reivindicada no máximo uma vez");
    }

    // ------------------------------------------------------------------
    // provedor FORA de transação
    // ------------------------------------------------------------------

    @Test
    void provedorChamadoForaDeTransacao() {
        tx.execute(s -> {
            UUID tid = createEmailToken(user, EmailTokenType.EMAIL_VERIFY);
            outbox.enqueue(user.getId(), EmailTokenType.EMAIL_VERIFY, tid);
            return null;
        });

        org.mockito.Mockito.doAnswer(invocation -> {
            // dentro do envio ao provedor, nenhuma transação de negócio aberta neste thread
            assertFalse(org.springframework.transaction.support.TransactionSynchronizationManager
                            .isActualTransactionActive(),
                    "provedor NÃO pode ser chamado dentro de transação de banco");
            return null;
        }).when(email).send(any(PreparedEmail.class));

        outbox.processOnceSynchronously();

        verify(email, times(1)).send(any(PreparedEmail.class));
    }

    // ------------------------------------------------------------------
    // helpers
    // ------------------------------------------------------------------

    private org.springframework.core.task.TaskExecutor directExecutor() {
        return Runnable::run;
    }

    private void awaitNoNextAttempt() {
        // backoff-ms=1; garante next_attempt_at vencido
        jdbc.update("UPDATE investfacil.email_outbox SET next_attempt_at = now() - interval '1 second'");
    }

    private int countOutbox() {
        Integer c = jdbc.queryForObject("SELECT count(*) FROM investfacil.email_outbox", Integer.class);
        return c == null ? 0 : c;
    }

    private int countTokensFor(UUID userId) {
        Integer c = jdbc.queryForObject(
                "SELECT count(*) FROM investfacil.email_tokens WHERE user_id = ?", Integer.class, userId);
        return c == null ? 0 : c;
    }

    private UUID createEmailToken(User u, EmailTokenType type) {
        EmailToken token = new EmailToken();
        token.setUserId(u.getId());
        token.setType(type);
        token.setTokenHash(TokenHasher.sha256Hex(TokenHasher.randomToken()));
        token.setExpiresAt(Instant.now().plus(Duration.ofHours(1)));
        EmailToken saved = emailTokens.save(token);
        return saved.getId();
    }

    private User newUser() {
        return tx.execute(s -> {
            User u = new User();
            u.setName("Outbox Teste");
            u.setEmail("outbox-" + UUID.randomUUID() + "@example.com");
            u.setPasswordHash("hash-bcrypt-de-teste");
            u.setRole(Role.USER);
            u.setVerified(true);
            u.setCreatedAt(Instant.now());
            u.setUpdatedAt(Instant.now());
            return users.save(u);
        });
    }
}
