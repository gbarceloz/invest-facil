package com.investfacil.api.goals;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface FinancialGoalRepository extends JpaRepository<FinancialGoal, UUID> {

    List<FinancialGoal> findByUserIdOrderByUpdatedAtDesc(UUID userId);

    Optional<FinancialGoal> findByIdAndUserId(UUID id, UUID userId);
}
