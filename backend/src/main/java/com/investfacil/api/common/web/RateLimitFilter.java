package com.investfacil.api.common.web;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.investfacil.api.common.error.ApiError;
import com.investfacil.api.config.AppProperties;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.time.Duration;
import java.util.Comparator;
import java.util.List;

/**
 * Rate limiting por IP + bucket de rota (SEC-001-07).
 *
 * O armazenamento é delegado a {@link RateLimitStore}: `memory` (default,
 * por instância) ou `redis` (compartilhado, INCR + EXPIRE atômico), com
 * degradação segura para memória local se o store falhar.
 *
 * Regras e cabeçalhos (X-RateLimit-Limit/X-RateLimit-Remaining, Retry-After
 * no 429, corpo RATE_LIMITED) são idênticos ao comportamento anterior.
 * Jamais usa X-Forwarded-For sem proxy confiável ({@link ClientIpResolver});
 * TRUST_PROXY permanece desligado por padrão e não é habilitado aqui.
 */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE + 20)
public class RateLimitFilter extends OncePerRequestFilter {

    private static final Logger log = LoggerFactory.getLogger(RateLimitFilter.class);

    private record Rule(String prefix, int limit, long windowSeconds) {
    }

    private static final List<Rule> RULES = List.of(
            // Limites por IP+bucket. O bloqueio por conta (5 falhas) é a defesa
            // principal contra força bruta; estes limites protegem a superfície.
            // Se o IP real não puder ser resolvido atrás de um proxy, os limites
            // são compartilhados — por isso não são agressivos a ponto de um
            // único cliente derrubar o login de todos em poucos segundos.
            new Rule("/api/v1/auth/register", 20, 3600),
            new Rule("/api/v1/auth/forgot-password", 15, 3600),
            new Rule("/api/v1/auth/reset-password", 20, 3600),
            new Rule("/api/v1/auth/login", 30, 300),
            new Rule("/api/v1/auth/mobile/login", 30, 300),
            new Rule("/api/v1/auth/google", 30, 300),
            new Rule("/api/v1/auth/mfa/verify", 20, 300),
            new Rule("/api/v1/auth/mobile/mfa/verify", 20, 300),
            new Rule("/api/v1/auth/refresh", 120, 300),
            new Rule("/api/v1/auth/mobile/refresh", 120, 300),
            new Rule("/api/v1/auth", 180, 300),
            new Rule("/api/v1", 1200, 60)
    ).stream().sorted(Comparator.comparingInt((Rule r) -> r.prefix().length()).reversed()).toList();

    private final boolean enabled;
    private final ClientIpResolver ipResolver;
    private final ObjectMapper objectMapper;
    private final RateLimitStore rateLimitStore;
    private final String keyPrefix;
    private final String hmacKey;

    public RateLimitFilter(AppProperties properties, ClientIpResolver ipResolver,
                           ObjectMapper objectMapper, RateLimitStore rateLimitStore) {
        this.enabled = properties.getRateLimit().isEnabled();
        this.ipResolver = ipResolver;
        this.objectMapper = objectMapper;
        this.rateLimitStore = rateLimitStore;
        this.keyPrefix = properties.getRateLimit().getKeyPrefix();
        this.hmacKey = properties.getRateLimit().getHmacKey();
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        String path = request.getRequestURI();
        return !enabled
                || "OPTIONS".equalsIgnoreCase(request.getMethod())
                || path.startsWith("/actuator")
                || path.startsWith("/swagger-ui")
                || path.startsWith("/v3/api-docs");
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response,
                                    FilterChain filterChain) throws ServletException, IOException {
        Rule rule = resolveRule(request.getRequestURI());
        if (rule == null) {
            filterChain.doFilter(request, response);
            return;
        }
        String key = RateLimitKeys.ipKey(keyPrefix, rule.prefix(), ipResolver.resolve(request), hmacKey);
        long now = System.currentTimeMillis();

        RateLimitStore.RateLimitResult result;
        try {
            result = rateLimitStore.incrementAndGet(key, Duration.ofSeconds(rule.windowSeconds()), rule.limit());
        } catch (RuntimeException ex) {
            // Degradação segura: store indisponível nunca derruba a API.
            log.warn("RATE_LIMIT_DEGRADED store indisponível error={}", ex.getClass().getSimpleName());
            filterChain.doFilter(request, response);
            return;
        }

        long used = result.count();
        long remaining = Math.max(0, rule.limit() - used);
        response.setHeader("X-RateLimit-Limit", String.valueOf(rule.limit()));
        response.setHeader("X-RateLimit-Remaining", String.valueOf(remaining));
        if (used > rule.limit()) {
            long retryAfter = Math.max(1, (result.resetAtEpochMillis() - now + 999) / 1000);
            response.setHeader("Retry-After", String.valueOf(retryAfter));
            response.setStatus(429);
            response.setContentType(MediaType.APPLICATION_JSON_VALUE);
            response.setCharacterEncoding("UTF-8");
            objectMapper.writeValue(response.getWriter(), ApiError.of(
                    429, "RATE_LIMITED",
                    "Muitas tentativas. Aguarde alguns instantes e tente novamente.",
                    request.getRequestId()));
            return;
        }
        filterChain.doFilter(request, response);
    }

    private Rule resolveRule(String path) {
        for (Rule rule : RULES) {
            if (path.startsWith(rule.prefix())) {
                return rule;
            }
        }
        return null;
    }
}
