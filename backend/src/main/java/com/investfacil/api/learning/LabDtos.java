package com.investfacil.api.learning;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.util.List;

public final class LabDtos {

    private LabDtos() {
    }

    public record BudgetItem(
            @Size(max = 80, message = "Categoria muito longa.") String category,
            @Size(max = 16, message = "Tipo inválido.") String kind,
            @DecimalMin(value = "0.00", message = "Valor não pode ser negativo.")
            @DecimalMax(value = "1000000000.00", message = "Valor muito alto.")
            @Digits(integer = 13, fraction = 2, message = "Valor inválido.")
            BigDecimal amount,
            Boolean essential
    ) {
    }

    public record BudgetRequest(
            @DecimalMin(value = "0.00", message = "Renda não pode ser negativa.")
            @DecimalMax(value = "1000000000.00", message = "Renda muito alta.")
            @Digits(integer = 13, fraction = 2, message = "Renda inválida.")
            BigDecimal monthlyIncome,
            @NotEmpty(message = "Informe ao menos uma despesa.")
            @Size(max = 30, message = "Máximo de 30 despesas.")
            List<@Valid BudgetItem> expenses,
            @DecimalMin(value = "0.00", message = "Meta de economia não pode ser negativa.")
            @Digits(integer = 13, fraction = 2, message = "Meta inválida.")
            BigDecimal savingsGoal
    ) {
    }

    public record BudgetResult(BigDecimal income, BigDecimal totalExpenses,
                               BigDecimal fixedExpenses, BigDecimal variableExpenses,
                               BigDecimal essentialExpenses, BigDecimal nonEssentialExpenses,
                               BigDecimal surplus, BigDecimal savingsCapacity,
                               int savingsRatePercent, String classification,
                               List<String> suggestions, String disclaimer) {
    }

    public record ReserveRequest(
            @DecimalMin(value = "1.00", message = "Despesa mensal deve ser maior que zero.")
            @DecimalMax(value = "1000000000.00", message = "Valor muito alto.")
            @Digits(integer = 13, fraction = 2, message = "Valor inválido.")
            BigDecimal monthlyExpenses,
            @Min(value = 1, message = "Cobertura mínima de 1 mês.")
            @Max(value = 24, message = "Cobertura máxima de 24 meses.")
            int months,
            @DecimalMin(value = "0.00", message = "Reserva não pode ser negativa.")
            @Digits(integer = 13, fraction = 2, message = "Valor inválido.")
            BigDecimal currentReserve
    ) {
    }

    public record ReserveResult(BigDecimal monthlyExpenses, int months, BigDecimal target,
                                BigDecimal currentReserve, BigDecimal gap,
                                int progressPercent, String status,
                                BigDecimal suggestedGoal, String disclaimer) {
    }
}
