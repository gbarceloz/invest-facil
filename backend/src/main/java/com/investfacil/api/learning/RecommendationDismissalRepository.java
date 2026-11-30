package com.investfacil.api.learning;

import org.springframework.data.jpa.repository.JpaRepository;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface RecommendationDismissalRepository
        extends JpaRepository<RecommendationDismissal, RecommendationDismissalId> {

    Optional<RecommendationDismissal> findByIdUserIdAndIdRecommendationKey(
            UUID userId, String recommendationKey);

    List<RecommendationDismissal> findByIdUserIdAndSnoozedUntilAfter(
            UUID userId, Instant now);
}
