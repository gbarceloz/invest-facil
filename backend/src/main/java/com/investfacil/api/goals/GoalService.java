package com.investfacil.api.goals;

import com.investfacil.api.common.error.BusinessException;
import com.investfacil.api.goals.GoalDtos.CreateGoalRequest;
import com.investfacil.api.goals.GoalDtos.EntryRequest;
import com.investfacil.api.goals.GoalDtos.GoalDetail;
import com.investfacil.api.goals.GoalDtos.GoalEntryView;
import com.investfacil.api.goals.GoalDtos.GoalSummary;
import com.investfacil.api.goals.GoalDtos.GoalView;
import com.investfacil.api.goals.GoalDtos.UpdateGoalRequest;
import com.investfacil.api.goals.GoalTypes.EntryKind;
import com.investfacil.api.goals.GoalTypes.Status;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.UUID;

@Service
public class GoalService {

    private static final String DISCLAIMER =
            "Valores informados por você. A projeção é uma estimativa matemática "
                    + "baseada nos aportes já registrados, sem rendimento, inflação ou "
                    + "garantia de resultado.";

    private final FinancialGoalRepository goals;
    private final GoalEntryRepository entries;

    public GoalService(FinancialGoalRepository goals, GoalEntryRepository entries) {
        this.goals = goals;
        this.entries = entries;
    }

    @Transactional(readOnly = true)
    public List<GoalView> list(UUID userId) {
        return goals.findByUserIdOrderByUpdatedAtDesc(userId).stream()
                .map(goal -> view(goal, entries.findByGoalIdOrderByOccurredAtDesc(goal.getId())))
                .toList();
    }

    @Transactional(readOnly = true)
    public GoalDetail get(UUID userId, UUID goalId) {
        FinancialGoal goal = require(userId, goalId);
        List<GoalEntry> list = entries.findByGoalIdOrderByOccurredAtDesc(goalId);
        return new GoalDetail(view(goal, list), list.stream().map(this::entryView).toList());
    }

    @Transactional
    public GoalView create(UUID userId, CreateGoalRequest request) {
        FinancialGoal goal = new FinancialGoal();
        goal.setUserId(userId);
        goal.setTitle(request.title().trim());
        goal.setCategory(request.category());
        goal.setTargetAmount(money(request.targetAmount()));
        goal.setInitialAmount(money(request.initialAmount() == null
                ? BigDecimal.ZERO : request.initialAmount()));
        goal.setCurrentAmount(goal.getInitialAmount());
        goal.setTargetDate(request.targetDate());
        goal.setPriority(request.priority() == null
                ? GoalTypes.Priority.MEDIUM : request.priority());
        goal.setNotes(trim(request.notes()));
        goal.setStatus(Status.ACTIVE);
        refreshCompletion(goal);
        goals.save(goal);
        return view(goal, List.of());
    }

    @Transactional
    public GoalView update(UUID userId, UUID goalId, UpdateGoalRequest request) {
        FinancialGoal goal = require(userId, goalId);
        List<GoalEntry> list = entries.findByGoalIdOrderByOccurredAtDesc(goalId);

        if (request.title() != null) goal.setTitle(request.title().trim());
        if (request.category() != null) goal.setCategory(request.category());
        if (request.targetAmount() != null) goal.setTargetAmount(money(request.targetAmount()));
        if (request.initialAmount() != null) goal.setInitialAmount(money(request.initialAmount()));
        if (request.targetDate() != null) goal.setTargetDate(request.targetDate());
        if (request.priority() != null) goal.setPriority(request.priority());
        if (request.notes() != null) goal.setNotes(trim(request.notes()));

        if (request.initialAmount() != null) {
            goal.setCurrentAmount(calculateCurrent(goal, list));
        }
        if (request.status() != null) {
            if (request.status() == Status.COMPLETED && goal.getCurrentAmount().compareTo(goal.getTargetAmount()) < 0) {
                throw BusinessException.badRequest("GOAL_NOT_REACHED",
                        "Registre aportes até atingir o valor desejado antes de concluir.");
            }
            goal.setStatus(request.status());
            if (request.status() != Status.COMPLETED) goal.setCompletedAt(null);
            if (request.status() == Status.COMPLETED) goal.setCompletedAt(Instant.now());
        } else {
            refreshCompletion(goal);
        }
        goals.save(goal);
        return view(goal, list);
    }

    @Transactional
    public void delete(UUID userId, UUID goalId) {
        FinancialGoal goal = require(userId, goalId);
        goals.delete(goal);
    }

    @Transactional
    public GoalView addEntry(UUID userId, UUID goalId, EntryRequest request) {
        FinancialGoal goal = require(userId, goalId);
        BigDecimal amount = money(request.amount());
        List<GoalEntry> list = entries.findByGoalIdOrderByOccurredAtDesc(goalId);
        BigDecimal current = calculateCurrent(goal, list);
        if (request.kind() == EntryKind.WITHDRAWAL && amount.compareTo(current) > 0) {
            throw BusinessException.badRequest("GOAL_WITHDRAWAL_EXCEEDS_BALANCE",
                    "A retirada não pode ser maior que o valor já registrado na meta.");
        }
        GoalEntry entry = new GoalEntry();
        entry.setGoalId(goalId);
        entry.setUserId(userId);
        entry.setKind(request.kind());
        entry.setAmount(amount);
        entry.setOccurredAt(request.occurredAt() == null ? Instant.now() : request.occurredAt());
        entry.setNote(trim(request.note()));
        entries.save(entry);

        list = entries.findByGoalIdOrderByOccurredAtDesc(goalId);
        goal.setCurrentAmount(calculateCurrent(goal, list));
        refreshCompletion(goal);
        goals.save(goal);
        return view(goal, list);
    }

    @Transactional(readOnly = true)
    public List<GoalEntryView> recentEntries(UUID userId) {
        return entries.findTop200ByUserIdOrderByOccurredAtDesc(userId).stream()
                .map(this::entryView)
                .toList();
    }

    /**
     * Histórico completo de aportes/saques do usuário. A Fina usa para calcular
     * a leitura "desde que entrou", sem o limite de 200 do feed da tela de metas.
     */
    @Transactional(readOnly = true)
    public List<GoalEntryView> allEntries(UUID userId) {
        return entries.findByUserIdOrderByOccurredAtDesc(userId).stream()
                .map(this::entryView)
                .toList();
    }

    @Transactional(readOnly = true)
    public GoalSummary summary(UUID userId) {        List<GoalView> all = list(userId);
        if (all.isEmpty()) {
            return new GoalSummary(0, 0, 0, 0, BigDecimal.ZERO, BigDecimal.ZERO, 0, null, null);
        }
        BigDecimal target = all.stream().map(GoalView::targetAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal current = all.stream().map(GoalView::currentAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        int active = (int) all.stream().filter(g -> g.status() == Status.ACTIVE).count();
        int paused = (int) all.stream().filter(g -> g.status() == Status.PAUSED).count();
        int completed = (int) all.stream().filter(g -> g.status() == Status.COMPLETED).count();
        GoalView next = all.stream()
                .filter(g -> g.status() == Status.ACTIVE)
                .findFirst().orElse(null);
        int percent = target.signum() == 0 ? 0
                : current.multiply(BigDecimal.valueOf(100))
                .divide(target, 0, RoundingMode.HALF_UP).intValue();
        return new GoalSummary(all.size(), active, paused, completed, target, current,
                Math.min(100, Math.max(0, percent)),
                next == null ? null : next.id(), next == null ? null : next.title());
    }

    private GoalView view(FinancialGoal goal, List<GoalEntry> list) {
        BigDecimal current = calculateCurrent(goal, list);
        BigDecimal remaining = goal.getTargetAmount().subtract(current).max(BigDecimal.ZERO);
        int progress = goal.getTargetAmount().signum() == 0 ? 0
                : current.multiply(BigDecimal.valueOf(100))
                .divide(goal.getTargetAmount(), 0, RoundingMode.HALF_UP).intValue();
        progress = Math.min(100, Math.max(0, progress));

        LocalDate projected = null;
        String basis = "Registre aportes para gerar uma projeção.";
        if (current.compareTo(goal.getTargetAmount()) >= 0) {
            basis = "Meta atingida com os valores registrados.";
        } else if (!list.isEmpty()) {
            Instant first = list.stream().map(GoalEntry::getOccurredAt)
                    .min(Instant::compareTo).orElse(Instant.now());
            long days = Math.max(1, ChronoUnit.DAYS.between(first, Instant.now()));
            BigDecimal net = current.subtract(goal.getInitialAmount());
            BigDecimal monthly = net.multiply(BigDecimal.valueOf(30))
                    .divide(BigDecimal.valueOf(days), 2, RoundingMode.HALF_UP);
            if (monthly.signum() > 0) {
                long months = remaining.divide(monthly, 0, RoundingMode.CEILING).longValue();
                projected = LocalDate.now(ZoneOffset.UTC).plusMonths(Math.min(months, 1200));
                basis = "Média líquida de " + monthly.setScale(2, RoundingMode.HALF_UP)
                        + " por mês desde o primeiro registro, sem rendimento.";
            } else {
                basis = "Sem aporte líquido positivo no histórico; projeção indisponível.";
            }
        }

        return new GoalView(goal.getId(), goal.getTitle(), goal.getCategory(),
                goal.getTargetAmount(), goal.getInitialAmount(), current, remaining, progress,
                goal.getTargetDate(), goal.getPriority(), goal.getStatus(), goal.getNotes(),
                goal.getCreatedAt(), goal.getUpdatedAt(), goal.getCompletedAt(),
                projected, basis, DISCLAIMER);
    }

    private GoalEntryView entryView(GoalEntry entry) {
        return new GoalEntryView(entry.getId(), entry.getKind(), entry.getAmount(),
                entry.getOccurredAt(), entry.getNote(), entry.getCreatedAt());
    }

    private FinancialGoal require(UUID userId, UUID goalId) {
        return goals.findByIdAndUserId(goalId, userId)
                .orElseThrow(() -> BusinessException.notFound("Meta não encontrada."));
    }

    private BigDecimal calculateCurrent(FinancialGoal goal, List<GoalEntry> list) {
        BigDecimal total = goal.getInitialAmount() == null
                ? BigDecimal.ZERO : goal.getInitialAmount();
        for (GoalEntry entry : list) {
            if (entry.getKind() == EntryKind.CONTRIBUTION) {
                total = total.add(entry.getAmount());
            } else {
                total = total.subtract(entry.getAmount());
            }
        }
        return total.max(BigDecimal.ZERO).setScale(2, RoundingMode.HALF_UP);
    }

    private void refreshCompletion(FinancialGoal goal) {
        if (goal.getStatus() == Status.PAUSED) return;
        boolean reached = goal.getCurrentAmount().compareTo(goal.getTargetAmount()) >= 0;
        if (reached) {
            goal.setStatus(Status.COMPLETED);
            if (goal.getCompletedAt() == null) goal.setCompletedAt(Instant.now());
        } else {
            goal.setStatus(Status.ACTIVE);
            goal.setCompletedAt(null);
        }
    }

    private static BigDecimal money(BigDecimal value) {
        return value.setScale(2, RoundingMode.HALF_UP);
    }

    private static String trim(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
