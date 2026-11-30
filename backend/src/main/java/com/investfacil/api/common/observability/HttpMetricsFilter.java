package com.investfacil.api.common.observability;

import io.micrometer.core.instrument.MeterRegistry;
import io.micrometer.core.instrument.Timer;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import org.springframework.web.servlet.HandlerMapping;

import java.io.IOException;
import java.util.concurrent.TimeUnit;

/**
 * Métricas HTTP de baixa cardinalidade: usa o padrão de rota do Spring, nunca a
 * URL com IDs, e não registra corpo, query string, e-mail ou token.
 */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE + 30)
public class HttpMetricsFilter extends OncePerRequestFilter {

    private final MeterRegistry registry;

    HttpMetricsFilter(MeterRegistry registry) {
        this.registry = registry;
    }

    @Autowired
    public HttpMetricsFilter(ObjectProvider<MeterRegistry> registry) {
        this.registry = registry.getIfAvailable();
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain chain) throws ServletException, IOException {
        long started = System.nanoTime();
        try {
            chain.doFilter(request, response);
        } finally {
            String pattern = (String) request.getAttribute(
                    HandlerMapping.BEST_MATCHING_PATTERN_ATTRIBUTE);
            String uri = pattern == null ? "UNKNOWN" : pattern;
            String status = Integer.toString(response.getStatus());
            if (registry != null) {
                Timer.builder("investfacil.http.server.requests")
                        .description("Tempo de resposta por rota e status")
                        .tag("method", request.getMethod())
                        .tag("uri", uri)
                        .tag("status", status)
                        .tag("outcome", outcome(response.getStatus()))
                        .publishPercentileHistogram()
                        .register(registry)
                        .record(System.nanoTime() - started, TimeUnit.NANOSECONDS);
            }
        }
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        String path = request.getRequestURI();
        return path.startsWith("/actuator") || path.startsWith("/v3/api-docs")
                || path.startsWith("/swagger-ui");
    }

    private String outcome(int status) {
        if (status >= 500) return "SERVER_ERROR";
        if (status >= 400) return "CLIENT_ERROR";
        if (status >= 300) return "REDIRECT";
        return "SUCCESS";
    }
}
