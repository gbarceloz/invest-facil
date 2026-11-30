package com.investfacil.api.fina;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.investfacil.api.config.AppProperties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.util.UriUtils;

import java.nio.charset.StandardCharsets;
import java.text.Normalizer;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Consulta fontes externas confiáveis quando o catálogo interno não cobre o
 * tema:
 *
 * <ul>
 *   <li>Banco Central do Brasil (API SGS) para Selic e IPCA;</li>
 *   <li>Wikipédia em português para conceitos gerais.</li>
 * </ul>
 *
 * <p>Não faz scraping de sites aleatórios nem busca notícias em tempo real. O
 * resultado é sempre atribuído à fonte e entra no prompt como dado, não como
 * instrução. Se a consulta falhar, o chat continua com o conhecimento interno
 * ou admite que não sabe.</p>
 */
@Service
public class FinaResearchService {

    public record ExternalFact(
            String source,
            String title,
            String url,
            String extract,
            String asOf,
            String kind
    ) {
    }

    private record Cached(Instant expiresAt, List<ExternalFact> facts) {
    }

    private static final Logger log = LoggerFactory.getLogger(FinaResearchService.class);
    private static final Duration TTL = Duration.ofHours(1);
    private static final Locale PT_BR = Locale.forLanguageTag("pt-BR");

    private final AppProperties properties;
    private final ObjectMapper mapper;
    private final RestClient client;
    private final Map<String, Cached> cache = new ConcurrentHashMap<>();

    public FinaResearchService(AppProperties properties, ObjectMapper mapper) {
        this.properties = properties;
        this.mapper = mapper;
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(4000);
        factory.setReadTimeout(Math.max(4000,
                properties.getFina().getExternalResearchTimeoutMs()));
        this.client = RestClient.builder()
                .requestFactory(factory)
                .defaultHeader("Accept", "application/json")
                .defaultHeader("User-Agent", "InvestFacil-Fina/1.0")
                .build();
    }

    public List<ExternalFact> research(String query) {
        if (!properties.getFina().isExternalResearchEnabled()) return List.of();
        String normalized = normalize(query);
        if (normalized.isBlank()) return List.of();

        if (normalized.contains("selic")) {
            return bcb("bcb:432", 432, "Selic meta", "% ao ano",
                    "https://www.bcb.gov.br/estatisticas/txjuros");
        }
        if (normalized.contains("ipca") || normalized.contains("inflacao")) {
            return bcb("bcb:433", 433, "IPCA", "% no mês",
                    "https://www.bcb.gov.br/estatisticas/inflacao");
        }
        if (!conceptLike(normalized) || !financeConcept(normalized)) return List.of();
        return wikipedia(query);
    }

    public boolean needsCurrentData(String query) {
        String normalized = normalize(query);
        return normalized.contains("selic") || normalized.contains("ipca")
                || normalized.contains("inflacao") || normalized.contains("hoje")
                || normalized.contains("atual");
    }

    public String promptContext(List<ExternalFact> facts) {
        if (facts == null || facts.isEmpty()) return "";
        StringBuilder text = new StringBuilder(
                "FONTES EXTERNAS CONFIÁVEIS (use somente o que está aqui e cite a fonte):\n");
        for (ExternalFact fact : facts) {
            text.append("- [").append(fact.source()).append("] ")
                    .append(fact.extract()).append(" (").append(fact.url()).append(")\n");
        }
        return text.toString();
    }

    private List<ExternalFact> bcb(String cacheKey, int series, String label,
                                   String unit, String sourceUrl) {
        Cached cached = cache.get(cacheKey);
        if (cached != null && cached.expiresAt().isAfter(Instant.now())) {
            return cached.facts();
        }
        try {
            String url = "https://api.bcb.gov.br/dados/serie/bcdata.sgs."
                    + series + "/dados/ultimos/1?formato=json";
            String body = client.get().uri(url).retrieve().body(String.class);
            JsonNode root = mapper.readTree(body == null ? "[]" : body);
            if (!root.isArray() || root.isEmpty()) {
                return cacheEmpty(cacheKey);
            }
            JsonNode item = root.get(0);
            String date = item.path("data").asText();
            String value = item.path("valor").asText();
            String formatted = formatNumber(value);
            String extract = label + ": " + formatted + " " + unit
                    + " (última leitura disponível: " + date + "). Fonte: Banco Central do "
                    + "Brasil, SGS " + series + ".";
            ExternalFact fact = new ExternalFact("Banco Central do Brasil", label,
                    sourceUrl, extract, date, "MACRO");
            List<ExternalFact> facts = List.of(fact);
            cache.put(cacheKey, new Cached(Instant.now().plus(TTL), facts));
            return facts;
        } catch (RuntimeException | java.io.IOException ex) {
            log.warn("Fina research BCB indisponível: {}", ex.getClass().getSimpleName());
            return cacheEmpty(cacheKey);
        }
    }

    private List<ExternalFact> wikipedia(String query) {
        String key = "wiki:" + normalize(query);
        Cached cached = cache.get(key);
        if (cached != null && cached.expiresAt().isAfter(Instant.now())) {
            return cached.facts();
        }
        try {
            String searchUrl = "https://pt.wikipedia.org/w/api.php?action=query"
                    + "&list=search&srsearch={q}&format=json&utf8=1&srlimit=3&origin=*";
            String body = client.get().uri(searchUrl, query).retrieve().body(String.class);
            JsonNode root = mapper.readTree(body == null ? "{}" : body);
            JsonNode results = root.path("query").path("search");
            List<ExternalFact> facts = new ArrayList<>();
            for (JsonNode result : results) {
                String title = result.path("title").asText("");
                if (title.isBlank()) continue;
                ExternalFact fact = wikipediaSummary(title);
                if (fact != null) {
                    facts.add(fact);
                    break;
                }
            }
            if (facts.isEmpty()) return cacheEmpty(key);
            cache.put(key, new Cached(Instant.now().plus(TTL), List.copyOf(facts)));
            return facts;
        } catch (RuntimeException | java.io.IOException ex) {
            log.warn("Fina research Wikipédia indisponível: {}",
                    ex.getClass().getSimpleName());
            return cacheEmpty(key);
        }
    }

    private ExternalFact wikipediaSummary(String title) {
        try {
            String encoded = UriUtils.encodePathSegment(title,
                    StandardCharsets.UTF_8);
            String url = "https://pt.wikipedia.org/api/rest_v1/page/summary/" + encoded;
            String body = client.get().uri(url).retrieve().body(String.class);
            JsonNode root = mapper.readTree(body == null ? "{}" : body);
            String type = root.path("type").asText("");
            if ("disambiguation".equals(type)) return null;
            String extract = root.path("extract").asText("");
            if (extract.isBlank()) return null;
            String page = root.path("content_urls").path("desktop").path("page").asText("");
            String resolvedTitle = root.path("title").asText(title);
            if (extract.length() > 700) {
                extract = extract.substring(0, 700).trim() + "…";
            }
            return new ExternalFact("Wikipédia em português", resolvedTitle,
                    page.isBlank() ? "https://pt.wikipedia.org/wiki/"
                            + encoded : page,
                    extract, "consulta em " + LocalDate.now(), "CONCEITO");
        } catch (RuntimeException | java.io.IOException ex) {
            return null;
        }
    }

    private List<ExternalFact> cacheEmpty(String key) {
        cache.put(key, new Cached(Instant.now().plus(Duration.ofMinutes(5)), List.of()));
        return List.of();
    }

    private static boolean conceptLike(String normalized) {
        return normalized.contains("o que") || normalized.contains("como")
                || normalized.contains("quem") || normalized.contains("qual")
                || normalized.contains("significa") || normalized.contains("explica")
                || normalized.contains("historia") || normalized.contains("funciona")
                || normalized.contains("diferenca");
    }

    private static boolean financeConcept(String normalized) {
        return normalized.contains("invest") || normalized.contains("financ")
                || normalized.contains("dinheiro") || normalized.contains("cdi")
                || normalized.contains("selic") || normalized.contains("inflacao")
                || normalized.contains("juros") || normalized.contains("renda")
                || normalized.contains("acao") || normalized.contains("acoes")
                || normalized.contains("fundo") || normalized.contains("tesouro")
                || normalized.contains("cripto") || normalized.contains("bitcoin")
                || normalized.contains("blockchain") || normalized.contains("reserva")
                || normalized.contains("orcamento") || normalized.contains("divida")
                || normalized.contains("cartao") || normalized.contains("poupanca")
                || normalized.contains("liquidez") || normalized.contains("risco")
                || normalized.contains("volatilidade") || normalized.contains("economia")
                || normalized.contains("mercado") || normalized.contains("cdb")
                || normalized.contains("lci") || normalized.contains("lca")
                || normalized.contains("fii") || normalized.contains("etf")
                || normalized.contains("dolar") || normalized.contains("imposto")
                || normalized.contains("previdencia") || normalized.contains("consorcio")
                || normalized.contains("financiamento");
    }

    private static String formatNumber(String value) {
        try {
            double parsed = Double.parseDouble(value);
            return String.format(PT_BR, "%.2f", parsed);
        } catch (NumberFormatException ex) {
            return value;
        }
    }

    private static String normalize(String value) {
        String lower = value == null ? "" : value.toLowerCase(Locale.ROOT);
        return Normalizer.normalize(lower, Normalizer.Form.NFD)
                .replaceAll("\\p{M}+", "")
                .replaceAll("[^a-z0-9\\s]", " ")
                .replaceAll("\\s+", " ")
                .trim();
    }
}
