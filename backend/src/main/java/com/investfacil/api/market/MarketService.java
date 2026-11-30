package com.investfacil.api.market;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.investfacil.api.config.AppProperties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.util.UriComponentsBuilder;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;

/**
 * Cotações informativas BTC/ETH/SOL.
 *
 * <p>Fonte primária: Binance (USD) + câmbio USD/BRL. Quando a Binance ou o
 * câmbio estão indisponíveis, usa a API pública do Mercado Bitcoin, que já
 * negocia em BRL. Se nenhuma fonte responder, devolve status UNAVAILABLE e
 * lista vazia — nunca inventa preço. Cada ativo carrega fonte e timestamp.</p>
 */
@Service
public class MarketService {

    private static final Logger log = LoggerFactory.getLogger(MarketService.class);
    private static final String DISCLAIMER =
            "Dados apenas informativos e educativos. Não constituem recomendação de investimento. "
                    + "A plataforma não executa ordens nem custodia valores.";
    private static final String MERCADO_BITCOIN =
            "https://api.mercadobitcoin.net/api/v4/tickers?symbols=BTC-BRL,ETH-BRL,SOL-BRL";

    private record Cache(MarketDtos.MarketResponse response, Instant expiresAt) {
    }

    private record BinanceTicker(String symbol,
                                 @JsonProperty("lastPrice") String lastPrice,
                                 @JsonProperty("priceChangePercent") String priceChangePercent,
                                 @JsonProperty("quoteVolume") String quoteVolume) {
    }

    private record MercadoBitcoinTicker(String pair, String last, String open, String vol,
                                        long date) {
    }

    private record FxResponse(java.util.Map<String, BigDecimal> rates) {
    }

    private final AppProperties properties;
    private final RestClient client;
    private volatile Cache cache;

    public MarketService(AppProperties properties) {
        this.properties = properties;
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(2500);
        factory.setReadTimeout(6000);
        this.client = RestClient.builder().requestFactory(factory).build();
    }

    public MarketDtos.MarketResponse assets() {
        Cache current = cache;
        if (current != null && current.expiresAt().isAfter(Instant.now())) {
            return current.response();
        }
        MarketDtos.MarketResponse response = fetch();
        cache = new Cache(response, Instant.now().plusSeconds(properties.getMarket().getCacheSeconds()));
        return response;
    }

    private MarketDtos.MarketResponse fetch() {
        if (!properties.getMarket().isEnabled()) {
            return fallback();
        }
        try {
            MarketDtos.MarketResponse binance = fetchBinance();
            if (binance != null) {
                return binance;
            }
        } catch (RuntimeException ex) {
            log.warn("Binance indisponível: {}", ex.getMessage());
        }
        try {
            MarketDtos.MarketResponse mercadoBitcoin = fetchMercadoBitcoin();
            if (mercadoBitcoin != null) {
                return mercadoBitcoin;
            }
        } catch (RuntimeException ex) {
            log.warn("Mercado Bitcoin indisponível: {}", ex.getMessage());
        }
        return fallback();
    }

    private MarketDtos.MarketResponse fetchBinance() {
        String symbols = "[\"BTCUSDT\",\"ETHUSDT\",\"SOLUSDT\"]";
        var uri = UriComponentsBuilder.fromUriString(properties.getMarket().getBaseUrl())
                .path("/api/v3/ticker/24hr")
                .queryParam("symbols", symbols)
                .build()
                .encode()
                .toUri();
        BinanceTicker[] tickers = client.get().uri(uri).retrieve().body(BinanceTicker[].class);
        BigDecimal fx = fetchFx();
        if (tickers == null || tickers.length == 0 || fx == null) {
            return null;
        }
        Instant now = Instant.now();
        List<MarketDtos.AssetView> assets = Arrays.stream(tickers)
                .map(ticker -> toView(ticker, fx, now))
                .toList();
        return new MarketDtos.MarketResponse(assets, "FRESH", now, DISCLAIMER);
    }

    private MarketDtos.MarketResponse fetchMercadoBitcoin() {
        MercadoBitcoinTicker[] tickers = client.get().uri(MERCADO_BITCOIN)
                .retrieve().body(MercadoBitcoinTicker[].class);
        if (tickers == null || tickers.length == 0) {
            return null;
        }
        List<MarketDtos.AssetView> assets = new ArrayList<>();
        for (MercadoBitcoinTicker ticker : tickers) {
            String symbol = ticker.pair().toUpperCase(Locale.ROOT).replace("-BRL", "");
            BigDecimal last = new BigDecimal(ticker.last());
            BigDecimal open = new BigDecimal(ticker.open());
            BigDecimal change = open.signum() == 0 ? BigDecimal.ZERO
                    : last.subtract(open).multiply(BigDecimal.valueOf(100))
                    .divide(open, 2, RoundingMode.HALF_UP);
            BigDecimal volume = new BigDecimal(ticker.vol()).multiply(last)
                    .setScale(2, RoundingMode.HALF_UP);
            assets.add(new MarketDtos.AssetView(symbol, displayName(symbol), last,
                    change, volume, "MERCADO_BITCOIN", Instant.ofEpochSecond(ticker.date())));
        }
        Instant updatedAt = assets.stream().map(MarketDtos.AssetView::quotedAt)
                .max(Comparator.naturalOrder()).orElse(Instant.now());
        return new MarketDtos.MarketResponse(assets, "FRESH", updatedAt, DISCLAIMER);
    }

    private BigDecimal fetchFx() {
        try {
            FxResponse response = client.get()
                    .uri(properties.getMarket().getFxUrl())
                    .retrieve()
                    .body(FxResponse.class);
            if (response != null && response.rates() != null
                    && response.rates().get("BRL") != null) {
                return response.rates().get("BRL");
            }
        } catch (RuntimeException ex) {
            log.warn("Câmbio USD/BRL indisponível: {}", ex.getMessage());
        }
        return null;
    }

    private MarketDtos.AssetView toView(BinanceTicker ticker, BigDecimal fx, Instant now) {
        BigDecimal usd = new BigDecimal(ticker.lastPrice());
        BigDecimal priceBrl = usd.multiply(fx).setScale(2, RoundingMode.HALF_UP);
        BigDecimal change = new BigDecimal(ticker.priceChangePercent()).setScale(2, RoundingMode.HALF_UP);
        BigDecimal volume = new BigDecimal(ticker.quoteVolume()).multiply(fx)
                .setScale(2, RoundingMode.HALF_UP);
        String symbol = ticker.symbol().replace("USDT", "");
        return new MarketDtos.AssetView(symbol, displayName(symbol), priceBrl, change,
                volume, "BINANCE", now);
    }

    private static String displayName(String symbol) {
        return switch (symbol) {
            case "BTC" -> "Bitcoin";
            case "ETH" -> "Ethereum";
            case "SOL" -> "Solana";
            default -> symbol;
        };
    }

    private MarketDtos.MarketResponse fallback() {
        // Nunca devolver números fictícios como se fossem cotação atual.
        return new MarketDtos.MarketResponse(List.of(), "UNAVAILABLE", Instant.now(), DISCLAIMER);
    }
}
