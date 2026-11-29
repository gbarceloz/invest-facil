package com.investfacil.api.simulator;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;
import java.util.List;

public final class FixedIncomeDtos {

    private FixedIncomeDtos() {
    }

    public enum Product {
        CDI, SELIC, SAVINGS, CDB, TREASURY_SELIC
    }

    public record FixedIncomeRequest(
            @NotNull(message = "Escolha o produto.")
            Product product,
            @NotNull(message = "Informe o valor inicial.")
            @DecimalMin(value = "0", message = "O valor inicial não pode ser negativo.")
            @Digits(integer = 13, fraction = 2, message = "Valor inválido.")
            BigDecimal initialAmount,
            @NotNull(message = "Informe o aporte mensal.")
            @DecimalMin(value = "0", message = "O aporte não pode ser negativo.")
            @Digits(integer = 13, fraction = 2, message = "Valor inválido.")
            BigDecimal monthlyContribution,
            @Min(value = 1, message = "O prazo mínimo é 1 mês.")
            @Max(value = 600, message = "O prazo máximo é 600 meses.")
            int months,
            @NotNull(message = "Informe a taxa anual de referência.")
            @DecimalMin(value = "0.01", message = "A taxa deve ser maior que zero.")
            @jakarta.validation.constraints.DecimalMax(value = "100", message = "Taxa máxima: 100% ao ano.")
            @Digits(integer = 3, fraction = 3, message = "Taxa inválida.")
            BigDecimal annualRatePercent,
            @DecimalMin(value = "0", message = "O percentual do CDI não pode ser negativo.")
            @jakarta.validation.constraints.DecimalMax(value = "300", message = "Percentual do CDI máximo: 300%.")
            @Digits(integer = 3, fraction = 2, message = "Percentual inválido.")
            BigDecimal percentOfRate,
            @DecimalMin(value = "0", message = "A inflação não pode ser negativa.")
            @jakarta.validation.constraints.DecimalMax(value = "100", message = "Inflação máxima: 100%.")
            @Digits(integer = 3, fraction = 3, message = "Inflação inválida.")
            BigDecimal inflationPercent,
            @DecimalMin(value = "0", message = "Os custos não podem ser negativos.")
            @Digits(integer = 13, fraction = 2, message = "Custo inválido.")
            BigDecimal costsAmount
    ) {
    }

    public record Point(int month, BigDecimal invested, BigDecimal grossBalance,
                        BigDecimal netBalance) {
    }

    public record FixedIncomeResult(
            Product product,
            BigDecimal effectiveAnnualRate,
            BigDecimal monthlyRate,
            BigDecimal investedAmount,
            BigDecimal grossAmount,
            BigDecimal grossYield,
            BigDecimal taxRatePercent,
            BigDecimal taxAmount,
            BigDecimal costsAmount,
            BigDecimal netAmount,
            BigDecimal netYield,
            BigDecimal realNetAmount,
            List<Point> series,
            List<String> assumptions,
            String rateSource,
            String disclaimer
    ) {
    }
}
