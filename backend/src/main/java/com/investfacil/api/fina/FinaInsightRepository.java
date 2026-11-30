package com.investfacil.api.fina;

import org.springframework.data.jpa.repository.JpaRepository;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface FinaInsightRepository extends JpaRepository<FinaInsight, UUID> {

    List<FinaInsight> findTop20ByUserIdOrderByGeneratedAtDesc(UUID userId);

    List<FinaInsight> findByUserIdAndStatusOrderByGeneratedAtDesc(UUID userId, String status);

    Optional<FinaInsight> findByIdAndUserId(UUID id, UUID userId);

    boolean existsByUserIdAndDedupeKey(UUID userId, String dedupeKey);

    long countByUserIdAndGeneratedAtAfter(UUID userId, Instant after);

    long countByUserIdAndStatus(UUID userId, String status);

    long countByUserIdAndPushedAtIsNotNullAndGeneratedAtAfter(UUID userId, Instant after);
}
