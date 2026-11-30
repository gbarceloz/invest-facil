package com.investfacil.api.paper;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface PaperPositionRepository extends JpaRepository<PaperPosition, PaperPositionId> {

    @Query("select p from PaperPosition p where p.id.portfolioId = :portfolioId order by p.id.symbol")
    List<PaperPosition> listByPortfolio(@Param("portfolioId") UUID portfolioId);

    @Query("select p from PaperPosition p where p.userId = :userId order by p.id.symbol")
    List<PaperPosition> listByUserId(@Param("userId") UUID userId);

    @Query("""
            select p from PaperPosition p
            where p.id.portfolioId = :portfolioId and upper(p.id.symbol) = upper(:symbol)
            """)
    Optional<PaperPosition> findOne(@Param("portfolioId") UUID portfolioId,
                                    @Param("symbol") String symbol);
}
