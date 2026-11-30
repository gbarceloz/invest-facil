package com.investfacil.api.common.web;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.investfacil.api.config.AppProperties;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.data.redis.connection.RedisConnection;
import org.springframework.data.redis.connection.RedisStandaloneConfiguration;
import org.springframework.data.redis.connection.lettuce.LettuceConnectionFactory;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.testcontainers.containers.GenericContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.utility.DockerImageName;

import java.time.Duration;
import java.util.concurrent.TimeUnit;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * SEC-001-07: {@link RedisRateLimitStore} contra Redis 7 real (Testcontainers).
 *
 * Ignorado automaticamente se Docker não estiver disponível
 * (`disabledWithoutDocker`). Nenhuma credencial/segredo é usado: container
 * efêmero sem senha.
 */
@Testcontainers(disabledWithoutDocker = true)
class RedisRateLimitStoreTest {

    @Container
    static final GenericContainer<?> REDIS =
            new GenericContainer<>(DockerImageName.parse("redis:7-alpine")).withExposedPorts(6379);

    private LettuceConnectionFactory connectionFactory;
    private StringRedisTemplate redisTemplate;

    @BeforeEach
    void setUp() {
        RedisStandaloneConfiguration config =
                new RedisStandaloneConfiguration(REDIS.getHost(), REDIS.getMappedPort(6379));
        connectionFactory = new LettuceConnectionFactory(config);
        connectionFactory.afterPropertiesSet();
        redisTemplate = new StringRedisTemplate(connectionFactory);
        redisTemplate.afterPropertiesSet();
        flushAll();
    }

    @AfterEach
    void tearDown() {
        connectionFactory.destroy();
    }

    // store-level: INCR + EXPIRE atômico, janela, reset

    @Test
    void atomicIncrExpireCountsAndSetsTtl() {
        RedisRateLimitStore store = new RedisRateLimitStore(redisTemplate);
        String key = "rl:test:atomic";

        RateLimitStore.RateLimitResult first = store.incrementAndGet(key, Duration.ofSeconds(60), 100);
        assertEquals(1, first.count());
        assertTrue(first.resetAtEpochMillis() > System.currentTimeMillis());

        assertEquals(2, store.incrementAndGet(key, Duration.ofSeconds(60), 100).count());
        assertEquals(3, store.incrementAndGet(key, Duration.ofSeconds(60), 100).count());

        Long ttlMillis = redisTemplate.getExpire(key, TimeUnit.MILLISECONDS);
        assertTrue(ttlMillis != null && ttlMillis > 0 && ttlMillis <= 60_000,
                "EXPIRE atômico deve definir TTL na criação da chave; ttl=" + ttlMillis);
    }

    @Test
    void keysExpireAfterWindow() throws InterruptedException {
        RedisRateLimitStore store = new RedisRateLimitStore(redisTemplate);
        String key = "rl:test:expiry";
        store.incrementAndGet(key, Duration.ofSeconds(1), 100);
        assertEquals(2, store.incrementAndGet(key, Duration.ofSeconds(1), 100).count());
        Thread.sleep(1_300);
        assertEquals(1, store.incrementAndGet(key, Duration.ofSeconds(1), 100).count(),
                "janela expirada reinicia contador");
    }

    @Test
    void resetDeletesKey() {
        RedisRateLimitStore store = new RedisRateLimitStore(redisTemplate);
        String key = "rl:test:reset";
        store.incrementAndGet(key, Duration.ofSeconds(60), 100);
        assertEquals(2, store.incrementAndGet(key, Duration.ofSeconds(60), 100).count());
        store.reset(key);
        assertFalse(Boolean.TRUE.equals(redisTemplate.hasKey(key)));
        assertEquals(1, store.incrementAndGet(key, Duration.ofSeconds(60), 100).count());
    }

    // filter-level: duas instâncias + Redis compartilham o mesmo limite

    @Test
    void twoFilterInstancesSharingRedisShareAggregatedLimit() throws Exception {
        AppProperties props = new AppProperties();
        props.getRateLimit().setEnabled(true);
        props.getSecurity().setTrustProxy(false);

        RateLimitStore shared = new RedisRateLimitStore(redisTemplate);
        RateLimitFilter filterA = newFilter(shared, props);
        RateLimitFilter filterB = newFilter(shared, props);

        String uri = "/api/v1/auth/login";
        String ip = "203.0.113.77";
        int limit = 30; // regra existente: login 30/5min por IP

        for (int i = 0; i < limit / 2; i++) {
            assertEquals(200, doRequest(filterA, uri, ip).getStatus());
            assertEquals(200, doRequest(filterB, uri, ip).getStatus());
        }
        assertEquals(429, doRequest(filterA, uri, ip).getStatus(), "limite agregado entre instâncias (A)");
        assertEquals(429, doRequest(filterB, uri, ip).getStatus(), "limite agregado entre instâncias (B)");
        assertEquals(200, doRequest(filterA, uri, "198.51.100.99").getStatus(), "IP distinto não bloqueado");
    }

    // helpers

    private void flushAll() {
        RedisConnection connection = connectionFactory.getConnection();
        try {
            connection.serverCommands().flushAll();
        } finally {
            connection.close();
        }
    }

    private RateLimitFilter newFilter(RateLimitStore store, AppProperties props) {
        ObjectMapper mapper = new ObjectMapper().findAndRegisterModules()
                .disable(com.fasterxml.jackson.databind.SerializationFeature.WRITE_DATES_AS_TIMESTAMPS);
        return new RateLimitFilter(props, new ClientIpResolver(props), mapper, store);
    }

    private MockHttpServletResponse doRequest(RateLimitFilter filter, String uri, String remoteAddr)
            throws Exception {
        MockHttpServletRequest req = new MockHttpServletRequest("POST", uri);
        req.setRequestURI(uri);
        req.setRemoteAddr(remoteAddr);
        MockHttpServletResponse res = new MockHttpServletResponse();
        filter.doFilter(req, res, new MockFilterChain());
        return res;
    }
}
