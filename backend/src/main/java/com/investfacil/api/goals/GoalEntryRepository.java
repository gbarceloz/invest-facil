package com.investfacil.api.goals;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface GoalEntryRepository extends JpaRepository<GoalEntry, UUID> {

    List<GoalEntry> findByGoalIdOrderByOccurredAtDesc(UUID goalId);

    List<GoalEntry> findByGoalIdAndUserIdOrderByOccurredAtDesc(UUID goalId, UUID userId);

    List<GoalEntry> findTop200ByUserIdOrderByOccurredAtDesc(UUID userId);

    List<GoalEntry> findByUserIdOrderByOccurredAtDesc(UUID userId);
}
