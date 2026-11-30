package com.investfacil.api.learning;

import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

@Service
public class LabService {

    private static final BigDecimal HUNDRED = BigDecimal.valueOf(100);

    public LabDtos.BudgetResult budget(LabDtos.BudgetRequest request) {
        BigDecimal income = money(request.monthlyIncome());
        BigDecimal fixed = BigDecimal.ZERO;
        BigDecimal variable = BigDecimal.ZERO;
        BigDecimal essential = BigDecimal.ZERO;
        BigDecimal nonEssential = BigDecimal.ZERO;
        for (LabDtos.BudgetItem item : request.expenses()) {
            BigDecimal amount = money(item.amount());
            String kind = item.kind() == null ? "" : item.kind().trim().toUpperCase(Locale.ROOT);
            if ("FIXED".equals(kind) || "FIXA".equals(kind)) {
                fixed = fixed.add(amount);
            } else {
                variable = variable.add(amount);
            }
            if (Boolean.FALSE.equals(item.essential())) {
                nonEssential = nonEssential.add(amount);
            } else {
                essential = essential.add(amount);
            }
        }
        BigDecimal total = fixed.add(variable);
        BigDecimal surplus = income.subtract(total);
        BigDecimal goal = request.savingsGoal() == null ? BigDecimal.ZERO : money(request.savingsGoal());
        BigDecimal savingsCapacity = surplus.max(BigDecimal.ZERO).max(goal);
        int savingsRate = income.signum() == 0 ? 0
                : savingsCapacity.multiply(HUNDRED).divide(income, 0, RoundingMode.HALF_UP).intValue();
        String classification = surplus.signum() < 0 ? "DEFICIT"
                : savingsRate >= 20 ? "HEALTHY"
                : savingsRate >= 10 ? "BALANCED" : "TIGHT";

        List<String> suggestions = new ArrayList<>();
        if (surplus.signum() < 0) {
            suggestions.add("O orçamento está negativo. Reduza primeiro despesas não essenciais e renegocie dívidas.");
            suggestions.add("Evite novas parcelas até o saldo mensal voltar a ser positivo.");
        } else if (savingsRate < 10) {
            suggestions.add("Separe uma quantia pequena, mas automática, logo no início do mês.");
            suggestions.add("Revise assinaturas e gastos variáveis: pequenos valores repetidos pesam no ano.");
        } else if (savingsRate < 20) {
            suggestions.add("Você já poupa. Tente elevar a reserva em alguns pontos percentuais sem cortar o essencial.");
        } else {
            suggestions.add("Boa capacidade de poupança. Direcione o excedente para reserva e metas com prazos claros.");
        }
        if (nonEssential.compareTo(essential) > 0) {
            suggestions.add("As despesas não essenciais superam as essenciais; confira se esse equilíbrio faz sentido.");
        }
        if (fixed.compareTo(income.multiply(BigDecimal.valueOf(0.5))) > 0 && income.signum() > 0) {
            suggestions.add("Despesas fixas acima de 50% da renda reduzem a flexibilidade do orçamento.");
        }
        return new LabDtos.BudgetResult(income, total, fixed, variable, essential, nonEssential,
                surplus, savingsCapacity, savingsRate, classification, suggestions,
                "Simulação educativa. Não representa aconselhamento financeiro individual nem movimenta dinheiro real.");
    }

    public LabDtos.ReserveResult reserve(LabDtos.ReserveRequest request) {
        BigDecimal expenses = money(request.monthlyExpenses());
        int months = Math.max(1, Math.min(24, request.months()));
        BigDecimal target = expenses.multiply(BigDecimal.valueOf(months)).setScale(2, RoundingMode.HALF_UP);
        BigDecimal current = money(request.currentReserve());
        BigDecimal gap = target.subtract(current).max(BigDecimal.ZERO);
        int progress = target.signum() == 0 ? 100
                : current.multiply(HUNDRED).divide(target, 0, RoundingMode.HALF_UP).intValue();
        progress = Math.max(0, Math.min(100, progress));
        String status = progress >= 100 ? "COMPLETE" : progress > 0 ? "PARTIAL" : "START";
        return new LabDtos.ReserveResult(expenses, months, target, current, gap, progress, status,
                target, "Reserva calculada sobre despesas informadas voluntariamente. O valor é uma referência educativa, não uma garantia.");
    }

    private static BigDecimal money(BigDecimal value) {
        return (value == null ? BigDecimal.ZERO : value).setScale(2, RoundingMode.HALF_UP);
    }
}
