package com.investfacil.api.common.web;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.investfacil.api.config.AppProperties;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * SEC-001-07: rate limiting sobre {@link RateLimitStore}.
 *
 * Regras e cabeçalhos inalterados; o que muda é o store ser injetável e
 * (opcionalmente) compartilhado entre instâncias.
 */
class RateLimitFilterSharedStoreTest {

    private static final String LOGIN = "/api/v1/auth/login";
    private static final int LOGIN_LIMIT = 30; // regra existente: 30/5min por IP
    private static final String IP_A = "203.0.113.10";
    private static final String IP_B = "198.51.100.23";

    // ------------------------------------------------------------------
    // (1) duas instâncias compartilhando o mesmo store => limite agregado
    // ------------------------------------------------------------------

    @Test
    void twoFilterInstancesSharingOneStoreShareAggregatedLimit() throws Exception {
        RateLimitStore shared = new InMemoryRateLimitStore();
        AppProperties props = defaultProps();
        RateLimitFilter filterA = newFilter(shared, props);
        RateLimitFilter filterB = newFilter(shared, props);

        // metade das requisições por cada instância, mesmo IP, mesmo bucket
        for (int i = 0; i < LOGIN_LIMIT / 2; i++) {
            assertEquals(200, doRequest(filterA, LOGIN, IP_A, null).getStatus(),
                    "instância A não deve bloquear dentro do limite agregado");
            assertEquals(200, doRequest(filterB, LOGIN, IP_A, null).getStatus(),
                    "instância B não deve bloquear dentro do limite agregado");
        }
        // consumimos exatamente LOGIN_LIMIT entre as duas instâncias

        MockHttpServletResponse viaA = doRequest(filterA, LOGIN, IP_A, null);
        assertEquals(429, viaA.getStatus(), "31ª requisição agregada deve bloquear na instância A");
        assertRateLimitHeaders(viaA, 0);
        assertTrue(viaA.getContentAsString().contains("RATE_LIMITED"));

        MockHttpServletResponse viaB = doRequest(filterB, LOGIN, IP_A, null);
        assertEquals(429, viaB.getStatus(), "32ª requisição agregada deve bloquear na instância B");
    }

    @Test
    void separateStoresPerInstanceWouldNotShare_whileSharedStoreDoes() throws Exception {
        // controle negativo: com stores independentes o limite NÃO é agregado
        AppProperties props = defaultProps();
        RateLimitFilter a = newFilter(new InMemoryRateLimitStore(), props);
        RateLimitFilter b = newFilter(new InMemoryRateLimitStore(), props);
        for (int i = 0; i < LOGIN_LIMIT / 2; i++) {
            a.doFilter(request(LOGIN, IP_A, null), new MockHttpServletResponse(), new MockFilterChain());
            b.doFilter(request(LOGIN, IP_A, null), new MockHttpServletResponse(), new MockFilterChain());
        }
        // total agregado = LOGIN_LIMIT, mas cada instância tem contador próprio
        assertEquals(200, doRequest(a, LOGIN, IP_A, null).getStatus(),
                "stores independentes: cada instância tem seu próprio limite (controle negativo)");
        assertEquals(200, doRequest(b, LOGIN, IP_A, null).getStatus(),
                "stores independentes: cada instância tem seu próprio limite (controle negativo)");
    }

    // ------------------------------------------------------------------
    // (2) IP distinto não bloqueado
    // ------------------------------------------------------------------

    @Test
    void distinctIpIsNotBlockedWhenAnotherIpExhaustsLimit() throws Exception {
        RateLimitStore shared = new InMemoryRateLimitStore();
        RateLimitFilter filter = newFilter(shared, defaultProps());

        for (int i = 0; i < LOGIN_LIMIT + 1; i++) {
            doRequest(filter, LOGIN, IP_A, null);
        }
        assertEquals(429, doRequest(filter, LOGIN, IP_A, null).getStatus(), "IP_A esgotou o limite");

        MockHttpServletResponse otherIp = doRequest(filter, LOGIN, IP_B, null);
        assertEquals(200, otherIp.getStatus(), "IP distinto não pode ser bloqueado pelo IP_A");
        assertRateLimitHeaders(otherIp, LOGIN_LIMIT - 1);
    }

    // ------------------------------------------------------------------
    // (3) X-Forwarded-For de peer não confiável é ignorado
    // ------------------------------------------------------------------

    @Test
    void forgedXForwardedForFromUntrustedPeerIsIgnored() throws Exception {
        RateLimitStore shared = new InMemoryRateLimitStore();
        AppProperties props = defaultProps();
        props.getSecurity().setTrustProxy(true);
        props.getSecurity().setTrustedProxies("10.0.0.1,10.0.0.2"); // peer atual NÃO é confiável
        RateLimitFilter filter = newFilter(shared, props);

        // atacante forja X-Forwarded-For diferente a cada requisição para
        // tentar resetar o bucket; peer remoto não é proxy confiável
        for (int i = 0; i < LOGIN_LIMIT; i++) {
            String spoofed = "198.51.100." + (i + 1) + ", 1.2.3.4";
            MockHttpServletResponse res = doRequest(filter, LOGIN, IP_A, spoofed);
            assertEquals(200, res.getStatus());
        }
        MockHttpServletResponse blocked = doRequest(filter, LOGIN, IP_A, "203.0.113.250");
        assertEquals(429, blocked.getStatus(),
                "XFF forjado de peer não confiável não pode contornar o limite");
    }

    @Test
    void forgedXForwardedForIgnoredWhenTrustProxyDisabled() throws Exception {
        RateLimitStore shared = new InMemoryRateLimitStore();
        RateLimitFilter filter = newFilter(shared, defaultProps()); // trustProxy=false

        for (int i = 0; i < LOGIN_LIMIT; i++) {
            doRequest(filter, LOGIN, IP_A, "198.51.100." + (i + 1));
        }
        assertEquals(429, doRequest(filter, LOGIN, IP_A, "8.8.8.8").getStatus(),
                "TRUST_PROXY=false: XFF nunca é considerado");
    }

    @Test
    void trustProxyIsNotEnabledByDefault() {
        AppProperties props = new AppProperties();
        assertFalse(props.getSecurity().isTrustProxy(), "TRUST_PROXY permanece desligado por padrão");
    }

    // ------------------------------------------------------------------
    // regras e cabeçalhos preservados
    // ------------------------------------------------------------------

    @Test
    void rulesAndHeadersAreUnchanged() throws Exception {
        RateLimitFilter filter = newFilter(new InMemoryRateLimitStore(), defaultProps());

        // bucket distinto não compartilha contador
        MockHttpServletResponse login = doRequest(filter, LOGIN, IP_A, null);
        assertEquals("30", login.getHeader("X-RateLimit-Limit"));
        assertEquals("29", login.getHeader("X-RateLimit-Remaining"));

        MockHttpServletResponse refresh = doRequest(filter, "/api/v1/auth/refresh", IP_A, null);
        assertEquals("120", refresh.getHeader("X-RateLimit-Limit"), "regra refresh inalterada");

        MockHttpServletResponse register = doRequest(filter, "/api/v1/auth/register", IP_A, null);
        assertEquals("20", register.getHeader("X-RateLimit-Limit"), "regra register inalterada");

        // rota fora das regras não é limitada
        MockHttpServletResponse other = doRequest(filter, "/api/v1/users/me", IP_A, null);
        assertEquals(200, other.getStatus());
    }

    @Test
    void rateLimitedResponseHasRetryAfterAnd429Body() throws Exception {
        RateLimitFilter filter = newFilter(new InMemoryRateLimitStore(), defaultProps());
        MockHttpServletResponse res = null;
        for (int i = 0; i <= LOGIN_LIMIT; i++) {
            res = doRequest(filter, LOGIN, IP_A, null);
        }
        assertEquals(429, res.getStatus());
        assertNotNull(res.getHeader("Retry-After"));
        assertTrue(Integer.parseInt(res.getHeader("Retry-After")) >= 1);
        assertEquals("30", res.getHeader("X-RateLimit-Limit"));
        assertEquals("0", res.getHeader("X-RateLimit-Remaining"));
        assertTrue(res.getContentType().startsWith("application/json"));
    }

    // ------------------------------------------------------------------
    // helpers
    // ------------------------------------------------------------------

    private void assertRateLimitHeaders(MockHttpServletResponse res, long expectedRemaining) {
        assertEquals(String.valueOf(LOGIN_LIMIT), res.getHeader("X-RateLimit-Limit"));
        assertEquals(String.valueOf(expectedRemaining), res.getHeader("X-RateLimit-Remaining"));
    }

    private RateLimitFilter newFilter(RateLimitStore store, AppProperties props) {
        ObjectMapper mapper = new ObjectMapper().findAndRegisterModules()
                .disable(com.fasterxml.jackson.databind.SerializationFeature.WRITE_DATES_AS_TIMESTAMPS);
        return new RateLimitFilter(props, new ClientIpResolver(props), mapper, store);
    }

    private AppProperties defaultProps() {
        AppProperties props = new AppProperties();
        props.getRateLimit().setEnabled(true);
        props.getSecurity().setTrustProxy(false);
        return props;
    }

    private MockHttpServletRequest request(String uri, String remoteAddr, String xForwardedFor) {
        MockHttpServletRequest req = new MockHttpServletRequest("POST", uri);
        req.setRequestURI(uri);
        req.setRemoteAddr(remoteAddr);
        if (xForwardedFor != null) {
            req.addHeader("X-Forwarded-For", xForwardedFor);
        }
        return req;
    }

    private MockHttpServletResponse doRequest(RateLimitFilter filter, String uri, String remoteAddr,
                                              String xForwardedFor) throws Exception {
        MockHttpServletResponse res = new MockHttpServletResponse();
        filter.doFilter(request(uri, remoteAddr, xForwardedFor), res, new MockFilterChain());
        return res;
    }
}
