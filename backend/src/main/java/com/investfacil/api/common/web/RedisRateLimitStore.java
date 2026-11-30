package com.investfacil.api.common.web;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.script.DefaultRedisScript;

import java.time.Duration;
import java.util.List;
import java.util.concurrent.TimeUnit;

/**
 * Store compartilhado via Redis (SEC-001-07), usando {@link StringRedisTemplate}.
 *
 * Contador atômico: script Lua executa `INCR` + `EXPIRE` numa única operação
 * no Redis (janela fixa; TTL só é aplicado ao criar a chave). Se o Redis
 * estiver indisponível, degrada para um {@link InMemoryRateLimitStore} local
 * e loga `RATE_LIMIT_DEGRADED` — nunca bloqueia a API inteira por falha do
 * store, nem falha aberta sem contagem.
 */
public class RedisRateLimitStore implements RateLimitStore {

    private static final Logger log = LoggerFactory.getLogger(RedisRateLimitStore.class);

    /**
     * INCR + EXPIRE atômicos (script Lua executado no servidor Redis).
     * Aplica TTL somente na criação da chave (current == 1).
     */
    private static final DefaultRedisScript<Long> INCR_AND_EXPIRE = new DefaultRedisScript<>("""
            local current = redis.call('INCR', KEYS[1])
            if current == 1 then
              redis.call('EXPIRE', KEYS[1], ARGV[1])
            end
            return current
            """, Long.class);

    private final StringRedisTemplate redis;
    private final RateLimitStore fallback;

    public RedisRateLimitStore(StringRedisTemplate redis) {
        this(redis, new InMemoryRateLimitStore());
    }

    public RedisRateLimitStore(StringRedisTemplate redis, RateLimitStore fallback) {
        this.redis = redis;
        this.fallback = fallback;
    }

    @Override
    public RateLimitResult incrementAndGet(String key, Duration window, int limit) {
        long windowSeconds = Math.max(1, window.getSeconds());
        try {
            Long count = redis.execute(INCR_AND_EXPIRE, List.of(key), String.valueOf(windowSeconds));
            if (count == null) {
                throw new IllegalStateException("Redis INCR/EXPIRE script returned null");
            }
            long now = System.currentTimeMillis();
            Long ttlMillis = redis.getExpire(key, TimeUnit.MILLISECONDS);
            long resetAt = now + (ttlMillis == null || ttlMillis < 0 ? window.toMillis() : ttlMillis);
            return new RateLimitResult(count, resetAt);
        } catch (RuntimeException ex) {
            log.warn("RATE_LIMIT_DEGRADED store=redis op=incrementAndGet error={}",
                    ex.getClass().getSimpleName());
            return fallback.incrementAndGet(key, window, limit);
        }
    }

    @Override
    public RateLimitResult peek(String key) {
        try {
            String value = redis.opsForValue().get(key);
            if (value == null || value.isBlank()) {
                return new RateLimitResult(0, 0);
            }
            long count = Long.parseLong(value.trim());
            Long ttlMillis = redis.getExpire(key, TimeUnit.MILLISECONDS);
            // TTL ausente (-1 = sem expiração) ou chave expirada (-2) tratados defensivamente
            if (ttlMillis != null && ttlMillis == 0L) {
                return new RateLimitResult(0, 0);
            }
            long resetAt = System.currentTimeMillis() + (ttlMillis == null || ttlMillis < 0 ? 0L : ttlMillis);
            return new RateLimitResult(count, resetAt);
        } catch (RuntimeException ex) {
            log.warn("RATE_LIMIT_DEGRADED store=redis op=peek error={}",
                    ex.getClass().getSimpleName());
            return fallback.peek(key);
        }
    }

    @Override
    public void reset(String key) {
        try {
            redis.delete(key);
        } catch (RuntimeException ex) {
            log.warn("RATE_LIMIT_DEGRADED store=redis op=reset error={}",
                    ex.getClass().getSimpleName());
            fallback.reset(key);
        }
    }
}
