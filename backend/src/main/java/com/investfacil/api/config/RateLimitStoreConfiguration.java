package com.investfacil.api.config;

import com.investfacil.api.common.web.InMemoryRateLimitStore;
import com.investfacil.api.common.web.RateLimitStore;
import com.investfacil.api.common.web.RedisRateLimitStore;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.redis.core.StringRedisTemplate;

/**
 * Seleção do {@link RateLimitStore} (SEC-001-07).
 *
 * `app.rate-limit.store=memory` (env `RATE_LIMIT_STORE=memory`, default):
 * in-memory por instância; Redis não é exigido nem contactado.
 *
 * `app.rate-limit.store=redis` (env `RATE_LIMIT_STORE=redis`): store
 * compartilhado via {@link StringRedisTemplate}; conexão vem de
 * `spring.data.redis.*`. Degrada para memória local se o Redis cair.
 */
@Configuration(proxyBeanMethods = false)
public class RateLimitStoreConfiguration {

    @Bean
    @ConditionalOnProperty(name = "app.rate-limit.store", havingValue = "memory", matchIfMissing = true)
    public RateLimitStore inMemoryRateLimitStore() {
        return new InMemoryRateLimitStore();
    }

    @Bean
    @ConditionalOnProperty(name = "app.rate-limit.store", havingValue = "redis")
    public RateLimitStore redisRateLimitStore(StringRedisTemplate stringRedisTemplate) {
        return new RedisRateLimitStore(stringRedisTemplate);
    }
}
