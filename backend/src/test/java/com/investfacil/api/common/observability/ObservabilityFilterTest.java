package com.investfacil.api.common.observability;

import io.micrometer.core.instrument.simple.SimpleMeterRegistry;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.web.servlet.HandlerMapping;

import java.util.concurrent.atomic.AtomicBoolean;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class ObservabilityFilterTest {

    @Test
    void opsMetricsRequiresConfiguredToken() throws Exception {
        OpsTokenFilter disabled = new OpsTokenFilter("");
        MockHttpServletResponse notFound = new MockHttpServletResponse();
        disabled.doFilter(new MockHttpServletRequest("GET", "/actuator/metrics"),
                notFound, (req, res) -> { });
        assertEquals(404, notFound.getStatus());

        OpsTokenFilter filter = new OpsTokenFilter("segredo");
        MockHttpServletResponse unauthorized = new MockHttpServletResponse();
        filter.doFilter(new MockHttpServletRequest("GET", "/actuator/metrics"),
                unauthorized, (req, res) -> { });
        assertEquals(401, unauthorized.getStatus());

        MockHttpServletRequest authorizedRequest = new MockHttpServletRequest(
                "GET", "/actuator/metrics");
        authorizedRequest.addHeader("X-Ops-Token", "segredo");
        MockHttpServletResponse authorized = new MockHttpServletResponse();
        AtomicBoolean reached = new AtomicBoolean(false);
        filter.doFilter(authorizedRequest, authorized, (req, res) -> reached.set(true));
        assertTrue(reached.get());

        MockHttpServletRequest api = new MockHttpServletRequest("GET", "/api/v1/goals");
        assertTrue(filter.shouldNotFilter(api));
        assertFalse(filter.shouldNotFilter(new MockHttpServletRequest(
                "GET", "/actuator/metrics/jvm.memory.used")));
    }

    @Test
    void httpMetricsUseRoutePatternNotRawUrl() throws Exception {
        SimpleMeterRegistry registry = new SimpleMeterRegistry();
        HttpMetricsFilter filter = new HttpMetricsFilter(registry);
        MockHttpServletRequest request = new MockHttpServletRequest("GET",
                "/api/v1/paper/portfolios/123e4567-e89b-12d3-a456-426614174000");
        request.setAttribute(HandlerMapping.BEST_MATCHING_PATTERN_ATTRIBUTE,
                "/api/v1/paper/portfolios/{id}");
        MockHttpServletResponse response = new MockHttpServletResponse();
        filter.doFilter(request, response, (req, res) ->
                ((MockHttpServletResponse) res).setStatus(200));

        var timer = registry.find("investfacil.http.server.requests")
                .tag("uri", "/api/v1/paper/portfolios/{id}")
                .tag("status", "200")
                .timer();
        assertTrue(timer != null && timer.count() == 1);
        assertTrue(registry.find("investfacil.http.server.requests")
                .tag("uri", "/api/v1/paper/portfolios/123e4567-e89b-12d3-a456-426614174000")
                .timer() == null);
    }
}
