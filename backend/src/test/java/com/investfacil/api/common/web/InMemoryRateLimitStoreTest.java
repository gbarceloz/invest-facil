package com.investfacil.api.common.web;

import org.junit.jupiter.api.Test;

import java.time.Duration;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class InMemoryRateLimitStoreTest {

    @Test
    void countsWithinWindowAndStartsNewWindowAfterExpiry() throws InterruptedException {
        InMemoryRateLimitStore store = new InMemoryRateLimitStore();
        RateLimitStore.RateLimitResult first = store.incrementAndGet("k", Duration.ofMillis(50), 10);
        assertEquals(1, first.count());
        assertEquals(2, store.incrementAndGet("k", Duration.ofMillis(50), 10).count());
        assertEquals(3, store.incrementAndGet("k", Duration.ofMillis(50), 10).count());
        assertTrue(first.resetAtEpochMillis() > System.currentTimeMillis());

        Thread.sleep(80); // janela expira
        assertEquals(1, store.incrementAndGet("k", Duration.ofMillis(50), 10).count());
    }

    @Test
    void keysAreIndependent() {
        InMemoryRateLimitStore store = new InMemoryRateLimitStore();
        store.incrementAndGet("a", Duration.ofSeconds(60), 10);
        assertEquals(1, store.incrementAndGet("b", Duration.ofSeconds(60), 10).count());
        assertEquals(2, store.incrementAndGet("a", Duration.ofSeconds(60), 10).count());
    }

    @Test
    void resetRemovesCounter() {
        InMemoryRateLimitStore store = new InMemoryRateLimitStore();
        store.incrementAndGet("k", Duration.ofSeconds(60), 10);
        store.incrementAndGet("k", Duration.ofSeconds(60), 10);
        store.reset("k");
        assertEquals(1, store.incrementAndGet("k", Duration.ofSeconds(60), 10).count());
        store.reset("nao-existe"); // não falha
    }
}
