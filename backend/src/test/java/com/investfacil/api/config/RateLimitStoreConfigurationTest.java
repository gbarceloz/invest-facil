package com.investfacil.api.config;

import com.investfacil.api.common.web.InMemoryRateLimitStore;
import com.investfacil.api.common.web.RateLimitStore;
import com.investfacil.api.common.web.RedisRateLimitStore;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import org.springframework.data.redis.connection.lettuce.LettuceConnectionFactory;
import org.springframework.data.redis.core.StringRedisTemplate;

import static org.junit.jupiter.api.Assertions.assertInstanceOf;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * SEC-001-07: `app.rate-limit.store=memory|redis` (env `RATE_LIMIT_STORE`).
 * `memory` é default; Redis não é obrigatório.
 */
class RateLimitStoreConfigurationTest {

    private final ApplicationContextRunner runner = new ApplicationContextRunner()
            .withUserConfiguration(RateLimitStoreConfiguration.class);

    @Test
    void memoryIsDefaultAndNeedsNoRedis() {
        runner.run(ctx -> {
            assertTrue(ctx.getBeanNamesForType(StringRedisTemplate.class).length == 0,
                    "nenhuma conexão Redis necessária no modo memory");
            assertInstanceOf(InMemoryRateLimitStore.class, ctx.getBean(RateLimitStore.class));
        });
    }

    @Test
    void explicitMemorySelection() {
        runner.withPropertyValues("app.rate-limit.store=memory")
                .run(ctx -> assertInstanceOf(InMemoryRateLimitStore.class, ctx.getBean(RateLimitStore.class)));
    }

    @Test
    void redisSelectionCreatesRedisStore() {
        runner.withPropertyValues("app.rate-limit.store=redis")
                .withBean(StringRedisTemplate.class, () -> {
                    StringRedisTemplate template = new StringRedisTemplate();
                    template.setConnectionFactory(new LettuceConnectionFactory()); // não conecta
                    return template;
                })
                .run(ctx -> assertInstanceOf(RedisRateLimitStore.class, ctx.getBean(RateLimitStore.class)));
    }
}
