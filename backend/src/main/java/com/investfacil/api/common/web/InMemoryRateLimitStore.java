package com.investfacil.api.common.web;

import java.time.Duration;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicLong;

/**
 * Implementação in-memory por instância (comportamento original do filtro).
 *
 * Default (`app.rate-limit.store=memory`). Não compartilha contadores entre
 * instâncias; janelas fixas com expiração preguiçosa + purge periódico.
 */
public class InMemoryRateLimitStore implements RateLimitStore {

    private record Window(long resetAtMillis, AtomicLong count) {
    }

    /** A cada N chamadas, remove janelas expiradas para não vazar memória. */
    private static final long PURGE_EVERY_N_CALLS = 2000;

    private final Map<String, Window> windows = new ConcurrentHashMap<>();
    private final AtomicLong calls = new AtomicLong();

    @Override
    public RateLimitResult incrementAndGet(String key, Duration window, int limit) {
        long now = System.currentTimeMillis();
        if (calls.incrementAndGet() % PURGE_EVERY_N_CALLS == 0) {
            purgeExpired(now);
        }
        long windowMillis = Math.max(1, window.toMillis());
        Window w = windows.compute(key, (ignored, existing) -> {
            if (existing == null || existing.resetAtMillis() <= now) {
                return new Window(now + windowMillis, new AtomicLong(1));
            }
            existing.count().incrementAndGet();
            return existing;
        });
        return new RateLimitResult(w.count().get(), w.resetAtMillis());
    }

    @Override
    public RateLimitResult peek(String key) {
        long now = System.currentTimeMillis();
        Window w = windows.get(key);
        if (w == null || w.resetAtMillis() <= now) {
            return new RateLimitResult(0, 0);
        }
        return new RateLimitResult(w.count().get(), w.resetAtMillis());
    }

    @Override
    public void reset(String key) {
        windows.remove(key);
    }

    private void purgeExpired(long now) {
        windows.entrySet().removeIf(entry -> entry.getValue().resetAtMillis() < now);
    }
}
