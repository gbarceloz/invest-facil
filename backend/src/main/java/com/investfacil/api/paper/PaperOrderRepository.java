package com.investfacil.api.paper;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface PaperOrderRepository extends JpaRepository<PaperOrder, UUID> {
    List<PaperOrder> findTop100ByPortfolioIdOrderByCreatedAtDesc(UUID portfolioId);
    List<PaperOrder> findByPortfolioIdOrderByCreatedAtAsc(UUID portfolioId);
    boolean existsByPortfolioIdAndIdempotencyKey(UUID portfolioId, String key);

    List<PaperOrder> findByUserIdOrderByCreatedAtDesc(UUID userId);
}
