package com.investfacil.api.paper;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "paper_positions", schema = "investfacil")
@Getter @Setter @NoArgsConstructor
public class PaperPosition {
    @EmbeddedId private PaperPositionId id;
    @Column(name = "user_id", nullable = false) private UUID userId;
    @Column(nullable = false, precision = 20, scale = 8) private BigDecimal quantity;
    @Column(name = "avg_price", nullable = false, precision = 20, scale = 2) private BigDecimal avgPrice;
    @Column(name = "realized_pnl", nullable = false, precision = 15, scale = 2)
    private BigDecimal realizedPnl = BigDecimal.ZERO;
    @Column(name = "updated_at", nullable = false) private Instant updatedAt = Instant.now();
}
