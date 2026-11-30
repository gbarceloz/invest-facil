package com.investfacil.api.paper;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class PaperDtos {

    private PaperDtos() {
    }

    public record CreatePortfolioRequest(
            @NotBlank(message = "Informe um nome.")
            @Size(max = 120, message = "Nome muito longo.")
            String name,
            @NotNull(message = "Informe o saldo fictício inicial.")
            @DecimalMin(value = "100.00", message = "Saldo inicial mínimo: R$ 100,00.")
            @Digits(integer = 13, fraction = 2, message = "Valor inválido.")
            BigDecimal initialBalance
    ) {
    }

    public record TradeRequest(
            @NotBlank(message = "Informe o ativo.")
            @Size(max = 16)
            String symbol,
            @NotBlank(message = "Informe a operação.")
            String side,
            @NotNull(message = "Informe a quantidade.")
            @DecimalMin(value = "0.00000001", message = "Quantidade inválida.")
            @Digits(integer = 12, fraction = 8, message = "Quantidade inválida.")
            BigDecimal quantity,
            @DecimalMin(value = "0", message = "Custos não podem ser negativos.")
            @Digits(integer = 13, fraction = 2, message = "Custo inválido.")
            BigDecimal fees,
            @NotBlank(message = "Chave de idempotência obrigatória.")
            @Size(max = 80)
            String idempotencyKey
    ) {
    }

    public record PositionView(
            String symbol,
            String name,
            BigDecimal quantity,
            BigDecimal avgPrice,
            BigDecimal currentPrice,
            BigDecimal marketValue,
            BigDecimal unrealizedPnl,
            BigDecimal realizedPnl,
            BigDecimal changePercent
    ) {
    }

    public record OrderView(
            UUID id,
            String symbol,
            String assetName,
            String side,
            BigDecimal quantity,
            BigDecimal price,
            String currency,
            String priceSource,
            Instant priceAt,
            BigDecimal fees,
            BigDecimal realizedPnl,
            BigDecimal cashAfter,
            Instant createdAt
    ) {
    }

    public record EquityPoint(Instant at, BigDecimal equity, BigDecimal cash) {
    }

    /**
     * Snapshot enxuto para a Fina. Usa o custo registrado nas posições, não
     * cotação ao vivo; é uma leitura educacional da simulação.
     */
    public record InsightsSnapshot(
            int portfolios,
            int positions,
            BigDecimal cash,
            BigDecimal investedAtCost,
            BigDecimal equityAtCost,
            String topSymbol,
            BigDecimal topPercent,
            int orders90d,
            int buys90d,
            int sells90d,
            int buysAfterRise,
            int sellsAfterDrop,
            Instant lastOrderAt,
            String basis
    ) {
    }

    public record PortfolioView(
            UUID id,
            String name,
            BigDecimal initialBalance,
            BigDecimal cashBalance,
            BigDecimal investedValue,
            BigDecimal marketValue,
            BigDecimal totalEquity,
            BigDecimal totalPnl,
            BigDecimal totalPnlPercent,
            List<PositionView> positions,
            List<OrderView> recentOrders,
            List<EquityPoint> equitySeries,
            String equityBasis,
            String priceStatus,
            Instant priceUpdatedAt,
            Instant createdAt,
            Instant updatedAt,
            Instant resetAt,
            String disclaimer
    ) {
    }
}
