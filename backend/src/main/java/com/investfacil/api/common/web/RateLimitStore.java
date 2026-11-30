package com.investfacil.api.common.web;

import java.time.Duration;

/**
 * Armazenamento de contadores para rate limiting (SEC-001-07).
 *
 * Permite trocar a implementação (memória local vs Redis compartilhado)
 * sem alterar regras nem cabeçalhos do {@link RateLimitFilter}.
 *
 * Chaves são opacas para a implementação; nunca contêm IP ou conta em
 * claro (ver {@link RateLimitKeys}).
 */
public interface RateLimitStore {

    /**
     * Incrementa o contador da chave dentro da janela e retorna o estado
     * corrente. Ao iniciar uma nova janela, o contador reinicia em 1 e a
     * janela expira automaticamente após {@code window}.
     *
     * @param key    chave opaca do bucket (já com hash/namespacing aplicado)
     * @param window duração da janela fixa
     * @param limit  limite da regra (informativo; o filtro decide 429)
     * @return contagem corrente e instante de reset da janela (epoch millis)
     */
    RateLimitResult incrementAndGet(String key, Duration window, int limit);

    /**
     * Lê o estado corrente da chave SEM incrementar (SEC-001-01).
     *
     * Diferente de {@link #incrementAndGet}, não cria nem avança contador.
     * Chave inexistente ou janela já expirada retorna {@code count=0} e
     * {@code resetAtEpochMillis=0}. Nunca falha por chave ausente.
     *
     * @param key chave opaca do bucket (já com hash/namespacing aplicado)
     * @return contagem corrente e instante de reset da janela (epoch millis)
     */
    RateLimitResult peek(String key);

    /**
     * Remove o contador da chave (ex.: limpeza após sucesso). Não falha se
     * a chave não existir.
     */
    void reset(String key);

    /**
     * @param count             contagem corrente da janela (1 = primeiro hit)
     * @param resetAtEpochMillis epoch millis em que a janela expira
     */
    record RateLimitResult(long count, long resetAtEpochMillis) {
    }
}
