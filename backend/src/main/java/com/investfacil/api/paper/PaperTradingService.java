package com.investfacil.api.paper;

import com.investfacil.api.common.error.BusinessException;
import com.investfacil.api.market.MarketDtos;
import com.investfacil.api.market.MarketService;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class PaperTradingService {

    private static final String DISCLAIMER =
            "Carteira e saldo fictícios para educação. Não há execução de ordens reais, "
                    + "custódia, recomendação ou garantia de resultado.";

    private final PaperPortfolioRepository portfolios;
    private final PaperPositionRepository positions;
    private final PaperOrderRepository orders;
    private final MarketService market;

    public PaperTradingService(PaperPortfolioRepository portfolios,
                               PaperPositionRepository positions,
                               PaperOrderRepository orders,
                               MarketService market) {
        this.portfolios = portfolios;
        this.positions = positions;
        this.orders = orders;
        this.market = market;
    }

    @Transactional(readOnly = true)
    public List<PaperDtos.PortfolioView> list(UUID userId) {
        MarketDtos.MarketResponse quotes = market.assets();
        return portfolios.findByUserIdOrderByUpdatedAtDesc(userId).stream()
                .map(portfolio -> view(portfolio, quotes))
                .toList();
    }

    @Transactional(readOnly = true)
    public PaperDtos.PortfolioView get(UUID userId, UUID portfolioId) {
        PaperPortfolio portfolio = require(userId, portfolioId);
        return view(portfolio, market.assets());
    }

    @Transactional
    public PaperDtos.PortfolioView create(UUID userId, PaperDtos.CreatePortfolioRequest request) {
        PaperPortfolio portfolio = new PaperPortfolio();
        portfolio.setUserId(userId);
        portfolio.setName(request.name().trim());
        BigDecimal initial = money(request.initialBalance());
        portfolio.setInitialBalance(initial);
        portfolio.setCashBalance(initial);
        portfolios.save(portfolio);
        return view(portfolio, market.assets());
    }

    @Transactional
    public PaperDtos.PortfolioView trade(UUID userId, UUID portfolioId,
                                         PaperDtos.TradeRequest request) {
        PaperPortfolio portfolio = portfolios.findByIdAndUserIdForUpdate(portfolioId, userId)
                .orElseThrow(() -> BusinessException.notFound("Carteira não encontrada."));
        String side = request.side().trim().toUpperCase(Locale.ROOT);
        if (!side.equals("BUY") && !side.equals("SELL")) {
            throw BusinessException.badRequest("PAPER_INVALID_SIDE", "Operação inválida.");
        }
        if (orders.existsByPortfolioIdAndIdempotencyKey(portfolioId, request.idempotencyKey())) {
            throw BusinessException.conflict("Operação já registrada. Atualize a carteira.");
        }
        String symbol = request.symbol().trim().toUpperCase(Locale.ROOT);
        Quote quote = quote(symbol);
        BigDecimal quantity = request.quantity().setScale(8, RoundingMode.DOWN);
        BigDecimal fees = request.fees() == null ? BigDecimal.ZERO
                : money(request.fees());
        BigDecimal gross = quote.price().multiply(quantity).setScale(2, RoundingMode.HALF_UP);
        PaperPosition position = positions.findOne(portfolioId, symbol)
                .orElse(null);
        BigDecimal realized = null;

        if (side.equals("BUY")) {
            BigDecimal cost = gross.add(fees);
            if (portfolio.getCashBalance().compareTo(cost) < 0) {
                throw BusinessException.badRequest("PAPER_INSUFFICIENT_CASH",
                        "Saldo fictício insuficiente para esta compra.");
            }
            BigDecimal oldQty = position == null ? BigDecimal.ZERO : position.getQuantity();
            BigDecimal oldAvg = position == null ? BigDecimal.ZERO : position.getAvgPrice();
            BigDecimal newQty = oldQty.add(quantity);
            BigDecimal newAvg = oldQty.multiply(oldAvg).add(quantity.multiply(quote.price()))
                    .divide(newQty, 2, RoundingMode.HALF_UP);
            if (position == null) {
                position = new PaperPosition();
                position.setId(new PaperPositionId(portfolioId, symbol));
                position.setUserId(userId);
                position.setRealizedPnl(BigDecimal.ZERO);
            }
            position.setQuantity(newQty);
            position.setAvgPrice(newAvg);
            position.setUpdatedAt(Instant.now());
            positions.save(position);
            portfolio.setCashBalance(portfolio.getCashBalance().subtract(cost));
        } else {
            if (position == null || position.getQuantity().compareTo(quantity) < 0) {
                throw BusinessException.badRequest("PAPER_INSUFFICIENT_POSITION",
                        "Você não possui essa quantidade do ativo.");
            }
            realized = quote.price().subtract(position.getAvgPrice()).multiply(quantity)
                    .subtract(fees).setScale(2, RoundingMode.HALF_UP);
            BigDecimal remaining = position.getQuantity().subtract(quantity);
            portfolio.setCashBalance(portfolio.getCashBalance()
                    .add(gross.subtract(fees)));
            if (remaining.signum() == 0) {
                positions.delete(position);
            } else {
                position.setQuantity(remaining.setScale(8, RoundingMode.DOWN));
                position.setRealizedPnl(position.getRealizedPnl().add(realized));
                position.setUpdatedAt(Instant.now());
                positions.save(position);
            }
        }
        portfolio.setCashBalance(portfolio.getCashBalance().max(BigDecimal.ZERO)
                .setScale(2, RoundingMode.HALF_UP));
        portfolios.save(portfolio);

        PaperOrder order = new PaperOrder();
        order.setPortfolioId(portfolioId);
        order.setUserId(userId);
        order.setIdempotencyKey(request.idempotencyKey());
        order.setSymbol(symbol);
        order.setAssetName(quote.name());
        order.setSide(side);
        order.setQuantity(quantity);
        order.setPrice(quote.price());
        order.setCurrency("BRL");
        order.setPriceSource(quote.source());
        order.setPriceAt(quote.at());
        order.setFees(fees);
        order.setRealizedPnl(realized);
        order.setCashAfter(portfolio.getCashBalance());
        try {
            orders.saveAndFlush(order);
        } catch (DataIntegrityViolationException duplicate) {
            throw BusinessException.conflict("Operação já registrada. Atualize a carteira.");
        }

        return view(portfolio, market.assets());
    }

    @Transactional
    public PaperDtos.PortfolioView reset(UUID userId, UUID portfolioId) {
        PaperPortfolio portfolio = portfolios.findByIdAndUserIdForUpdate(portfolioId, userId)
                .orElseThrow(() -> BusinessException.notFound("Carteira não encontrada."));
        positions.deleteAll(positions.listByPortfolio(portfolioId));
        portfolio.setCashBalance(portfolio.getInitialBalance());
        portfolio.setResetAt(Instant.now());
        portfolios.save(portfolio);
        return view(portfolio, market.assets());
    }

    @Transactional(readOnly = true)
    public PaperDtos.InsightsSnapshot insightsSnapshot(UUID userId) {
        return insightsSnapshot(userId,
                Instant.now().minus(90, java.time.temporal.ChronoUnit.DAYS));
    }

    /**
     * Mesma leitura usada pela Fina, mas com uma janela explícita. Para o
     * recorte "desde que entrou", a Fina passa {@link Instant#EPOCH}.
     */
    public PaperDtos.InsightsSnapshot insightsSnapshot(UUID userId, Instant since) {
        List<PaperPortfolio> list = portfolios.findByUserIdOrderByUpdatedAtDesc(userId);
        List<PaperPosition> positionList = positions.listByUserId(userId);
        BigDecimal cash = list.stream().map(PaperPortfolio::getCashBalance)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        Map<String, BigDecimal> bySymbol = new java.util.HashMap<>();
        BigDecimal invested = BigDecimal.ZERO;
        for (PaperPosition position : positionList) {
            BigDecimal value = position.getAvgPrice().multiply(position.getQuantity());
            invested = invested.add(value);
            bySymbol.merge(position.getId().getSymbol(), value, BigDecimal::add);
        }
        Map.Entry<String, BigDecimal> top = bySymbol.entrySet().stream()
                .max(Map.Entry.comparingByValue()).orElse(null);
        BigDecimal topPercent = top == null || invested.signum() == 0 ? BigDecimal.ZERO
                : top.getValue().multiply(BigDecimal.valueOf(100))
                .divide(invested, 1, RoundingMode.HALF_UP);
        Instant windowStart = since == null ? Instant.EPOCH : since;
        List<PaperOrder> recent = orders.findByUserIdOrderByCreatedAtDesc(userId).stream()
                .filter(order -> !order.getCreatedAt().isBefore(windowStart))
                .toList();
        List<PaperOrder> chronological = new ArrayList<>(recent);
        java.util.Collections.reverse(chronological);
        Map<String, BigDecimal> lastPrice = new java.util.HashMap<>();
        int buysAfterRise = 0;
        int sellsAfterDrop = 0;
        for (PaperOrder order : chronological) {
            BigDecimal previous = lastPrice.get(order.getSymbol());
            if (previous != null) {
                BigDecimal thresholdUp = previous.multiply(new BigDecimal("1.02"));
                BigDecimal thresholdDown = previous.multiply(new BigDecimal("0.98"));
                if ("BUY".equals(order.getSide()) && order.getPrice().compareTo(thresholdUp) >= 0) {
                    buysAfterRise++;
                }
                if ("SELL".equals(order.getSide()) && order.getPrice().compareTo(thresholdDown) <= 0) {
                    sellsAfterDrop++;
                }
            }
            lastPrice.put(order.getSymbol(), order.getPrice());
        }
        int buys = (int) recent.stream().filter(o -> "BUY".equals(o.getSide())).count();
        int sells = (int) recent.stream().filter(o -> "SELL".equals(o.getSide())).count();
        Instant lastOrderAt = recent.isEmpty() ? null : recent.get(0).getCreatedAt();
        return new PaperDtos.InsightsSnapshot(list.size(), positionList.size(), money(cash),
                money(invested), money(cash.add(invested)),
                top == null ? null : top.getKey(), topPercent, recent.size(), buys, sells,
                buysAfterRise, sellsAfterDrop, lastOrderAt,
                "Valores ao custo registrado na simulação, sem cotação ao vivo. "
                        + "Não representam patrimônio real.");
    }

    private PaperDtos.PortfolioView view(PaperPortfolio portfolio,
                                          MarketDtos.MarketResponse quotes) {
        Map<String, MarketDtos.AssetView> prices = quotes.assets().stream()
                .collect(Collectors.toMap(MarketDtos.AssetView::symbol,
                        Function.identity(), (a, b) -> a));
        List<PaperPosition> list = positions.listByPortfolio(portfolio.getId());
        List<PaperDtos.PositionView> positionViews = new ArrayList<>();
        BigDecimal marketValue = BigDecimal.ZERO;
        BigDecimal invested = BigDecimal.ZERO;

        for (PaperPosition position : list) {
            MarketDtos.AssetView asset = prices.get(position.getId().getSymbol());
            BigDecimal current = asset == null ? null : asset.priceBrl();
            BigDecimal value = current == null ? position.getAvgPrice().multiply(position.getQuantity())
                    : current.multiply(position.getQuantity());
            BigDecimal unrealized = current == null ? null
                    : current.subtract(position.getAvgPrice()).multiply(position.getQuantity());
            marketValue = marketValue.add(value);
            invested = invested.add(position.getAvgPrice().multiply(position.getQuantity()));
            positionViews.add(new PaperDtos.PositionView(
                    position.getId().getSymbol(),
                    asset == null ? position.getId().getSymbol() : asset.name(),
                    position.getQuantity(), position.getAvgPrice(), current,
                    money(value), unrealized == null ? null : money(unrealized),
                    money(position.getRealizedPnl()),
                    current == null || position.getAvgPrice().signum() == 0 ? null
                            : current.subtract(position.getAvgPrice())
                            .multiply(BigDecimal.valueOf(100))
                            .divide(position.getAvgPrice(), 2, RoundingMode.HALF_UP)));
        }

        BigDecimal equity = portfolio.getCashBalance().add(marketValue);
        BigDecimal pnl = equity.subtract(portfolio.getInitialBalance());
        BigDecimal pnlPercent = portfolio.getInitialBalance().signum() == 0 ? BigDecimal.ZERO
                : pnl.multiply(BigDecimal.valueOf(100))
                .divide(portfolio.getInitialBalance(), 2, RoundingMode.HALF_UP);

        List<PaperDtos.OrderView> orderViews = orders
                .findTop100ByPortfolioIdOrderByCreatedAtDesc(portfolio.getId()).stream()
                .map(order -> new PaperDtos.OrderView(order.getId(), order.getSymbol(),
                        order.getAssetName(), order.getSide(), order.getQuantity(),
                        order.getPrice(), order.getCurrency(), order.getPriceSource(),
                        order.getPriceAt(), order.getFees(), order.getRealizedPnl(),
                        order.getCashAfter(), order.getCreatedAt()))
                .toList();

        List<PaperDtos.EquityPoint> equitySeries = equitySeries(portfolio);
        return new PaperDtos.PortfolioView(portfolio.getId(), portfolio.getName(),
                portfolio.getInitialBalance(), portfolio.getCashBalance(),
                money(invested), money(marketValue), money(equity), money(pnl), pnlPercent,
                positionViews, orderViews, equitySeries,
                "Patrimônio reconstruído com o preço registrado em cada operação; "
                        + "não é uma série histórica de mercado.",
                quotes.status(), quotes.updatedAt(),
                portfolio.getCreatedAt(), portfolio.getUpdatedAt(), portfolio.getResetAt(),
                DISCLAIMER);
    }

    private List<PaperDtos.EquityPoint> equitySeries(PaperPortfolio portfolio) {
        List<PaperOrder> chronological = orders
                .findByPortfolioIdOrderByCreatedAtAsc(portfolio.getId());
        Instant since = portfolio.getResetAt() == null ? portfolio.getCreatedAt()
                : portfolio.getResetAt();
        BigDecimal cash = portfolio.getInitialBalance();
        Map<String, BigDecimal> quantities = new java.util.HashMap<>();
        Map<String, BigDecimal> lastPrices = new java.util.HashMap<>();
        List<PaperDtos.EquityPoint> series = new ArrayList<>();
        series.add(new PaperDtos.EquityPoint(since, money(cash), money(cash)));
        for (PaperOrder order : chronological) {
            if (order.getCreatedAt().isBefore(since)) {
                continue;
            }
            BigDecimal signed = order.getSide().equals("BUY")
                    ? order.getQuantity() : order.getQuantity().negate();
            quantities.merge(order.getSymbol(), signed, BigDecimal::add);
            lastPrices.put(order.getSymbol(), order.getPrice());
            BigDecimal delta = order.getQuantity().multiply(order.getPrice())
                    .add(order.getFees() == null ? BigDecimal.ZERO : order.getFees());
            cash = order.getSide().equals("BUY") ? cash.subtract(delta) : cash.add(
                    order.getQuantity().multiply(order.getPrice())
                            .subtract(order.getFees() == null ? BigDecimal.ZERO : order.getFees()));
            BigDecimal holdings = quantities.entrySet().stream()
                    .map(entry -> entry.getValue().max(BigDecimal.ZERO)
                            .multiply(lastPrices.getOrDefault(entry.getKey(), BigDecimal.ZERO)))
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
            series.add(new PaperDtos.EquityPoint(order.getCreatedAt(),
                    money(cash.add(holdings)), money(cash)));
        }
        return series;
    }

    private PaperPortfolio require(UUID userId, UUID portfolioId) {
        return portfolios.findByIdAndUserId(portfolioId, userId)
                .orElseThrow(() -> BusinessException.notFound("Carteira não encontrada."));
    }

    private Quote quote(String symbol) {
        MarketDtos.MarketResponse response = market.assets();
        if (!"FRESH".equals(response.status())) {
            throw BusinessException.unavailable(
                    "Cotação indisponível. A operação não foi executada.");
        }
        MarketDtos.AssetView asset = response.assets().stream()
                .filter(item -> item.symbol().equalsIgnoreCase(symbol))
                .findFirst()
                .orElseThrow(() -> BusinessException.badRequest("PAPER_UNKNOWN_ASSET",
                        "Ativo sem cotação confiável disponível."));
        return new Quote(asset.symbol(), asset.name(), asset.priceBrl(),
                asset.source(), asset.quotedAt());
    }

    private record Quote(String symbol, String name, BigDecimal price,
                         String source, Instant at) {
    }

    private static BigDecimal money(BigDecimal value) {
        return value.setScale(2, RoundingMode.HALF_UP);
    }
}
