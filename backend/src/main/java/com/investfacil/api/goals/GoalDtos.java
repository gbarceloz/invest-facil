package com.investfacil.api.goals;

import com.investfacil.api.goals.GoalTypes.Category;
import com.investfacil.api.goals.GoalTypes.EntryKind;
import com.investfacil.api.goals.GoalTypes.Priority;
import com.investfacil.api.goals.GoalTypes.Status;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public final class GoalDtos {

    private GoalDtos() {
    }

    public record CreateGoalRequest(
            @NotBlank(message = "Informe um nome para a meta.")
            @Size(max = 120, message = "O nome deve ter no máximo 120 caracteres.")
            String title,
            @NotNull(message = "Escolha uma categoria.")
            Category category,
            @NotNull(message = "Informe o valor desejado.")
            @DecimalMin(value = "0.01", message = "O valor desejado deve ser maior que zero.")
            @Digits(integer = 13, fraction = 2, message = "Valor com formato inválido.")
            BigDecimal targetAmount,
            @DecimalMin(value = "0", message = "O valor inicial não pode ser negativo.")
            @Digits(integer = 13, fraction = 2, message = "Valor com formato inválido.")
            BigDecimal initialAmount,
            LocalDate targetDate,
            Priority priority,
            @Size(max = 500, message = "As observações devem ter no máximo 500 caracteres.")
            String notes
    ) {
    }

    public record UpdateGoalRequest(
            @Size(min = 2, max = 120, message = "O nome deve ter entre 2 e 120 caracteres.")
            String title,
            Category category,
            @DecimalMin(value = "0.01", message = "O valor desejado deve ser maior que zero.")
            @Digits(integer = 13, fraction = 2, message = "Valor com formato inválido.")
            BigDecimal targetAmount,
            @DecimalMin(value = "0", message = "O valor inicial não pode ser negativo.")
            @Digits(integer = 13, fraction = 2, message = "Valor com formato inválido.")
            BigDecimal initialAmount,
            LocalDate targetDate,
            Priority priority,
            Status status,
            @Size(max = 500, message = "As observações devem ter no máximo 500 caracteres.")
            String notes
    ) {
    }

    public record EntryRequest(
            @NotNull(message = "Informe o tipo de movimentação.")
            EntryKind kind,
            @NotNull(message = "Informe o valor.")
            @DecimalMin(value = "0.01", message = "O valor deve ser maior que zero.")
            @Digits(integer = 13, fraction = 2, message = "Valor com formato inválido.")
            BigDecimal amount,
            Instant occurredAt,
            @Size(max = 300, message = "A observação deve ter no máximo 300 caracteres.")
            String note
    ) {
    }

    public record GoalEntryView(UUID id, EntryKind kind, BigDecimal amount,
                                Instant occurredAt, String note, Instant createdAt) {
    }

    public record GoalView(
            UUID id,
            String title,
            Category category,
            BigDecimal targetAmount,
            BigDecimal initialAmount,
            BigDecimal currentAmount,
            BigDecimal remainingAmount,
            int progressPercent,
            LocalDate targetDate,
            Priority priority,
            Status status,
            String notes,
            Instant createdAt,
            Instant updatedAt,
            Instant completedAt,
            LocalDate projectedCompletionDate,
            String projectionBasis,
            String disclaimer
    ) {
    }

    public record GoalDetail(GoalView goal, List<GoalEntryView> entries) {
    }

    public record GoalSummary(
            int total,
            int active,
            int paused,
            int completed,
            BigDecimal targetAmount,
            BigDecimal currentAmount,
            int progressPercent,
            UUID nextGoalId,
            String nextGoalTitle
    ) {
    }
}
