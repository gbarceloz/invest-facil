package com.investfacil.api.common.web;

import org.junit.jupiter.api.Test;
import org.springframework.data.redis.connection.lettuce.LettuceConnectionFactory;
import org.springframework.data.redis.core.StringRedisTemplate;

import java.time.Duration;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;

/**
 * SEC-001-07: se o Redis estiver indisponível, o store degrada para
 * in-memory local (log RATE_LIMIT_DEGRADED) e NÃO propaga erro nem bloqueia
 * a API. Não exige Docker: aponta para uma porta morta.
 */
class RedisRateLimitStoreDegradationTest {

    @Test
    void redisDownFallsBackToInMemoryWithoutThrowing() {
        LettuceConnectionFactory factory = new LettuceConnectionFactory("127.0.0.1", 1); // porta morta
        factory.afterPropertiesSet();
        try {
            StringRedisTemplate template = new StringRedisTemplate(factory);
            template.afterPropertiesSet();
            RedisRateLimitStore store = new RedisRateLimitStore(template);

            RateLimitStore.RateLimitResult first = assertDoesNotThrow(
                    () -> store.incrementAndGet("k", Duration.ofSeconds(60), 100));
            assertEquals(1, first.count(), "fallback in-memory conta localmente");
            assertEquals(2, store.incrementAndGet("k", Duration.ofSeconds(60), 100).count());
            assertDoesNotThrow(() -> store.reset("k"), "reset não propaga falha do Redis");
            assertEquals(1, store.incrementAndGet("k", Duration.ofSeconds(60), 100).count());
        } finally {
            factory.destroy();
        }
    }
}
