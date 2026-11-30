package com.investfacil.api.paper;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "paper_orders", schema = "investfacil")
@Getter @Setter @NoArgsConstructor
public class PaperOrder {
    @Id private UUID id;
    @Column(name = "portfolio_id", nullable = false) private UUID portfolioId;
    @Column(name = "user_id", nullable = false) private UUID userId;
    @Column(name = "idempotency_key", nullable = false, length = 80) private String idempotencyKey;
    @Column(nullable = false, length = 16) private String symbol;
    @Column(name = "asset_name", nullable = false, length = 80) private String assetName;
    @Column(nullable = false, length = 8) private String side;
    @Column(nullable = false, precision = 20, scale = 8) private BigDecimal quantity;
    @Column(nullable = false, precision = 20, scale = 2) private BigDecimal price;
    @Column(nullable = false, length = 8) private String currency = "BRL";
    @Column(name = "price_source", nullable = false, length = 80) private String priceSource;
    @Column(name = "price_at", nullable = false) private Instant priceAt;
    @Column(nullable = false, precision = 15, scale = 2) private BigDecimal fees = BigDecimal.ZERO;
    @Column(name = "realized_pnl", precision = 15, scale = 2) private BigDecimal realizedPnl;
    @Column(name = "cash_after", nullable = false, precision = 15, scale = 2) private BigDecimal cashAfter;
    @Column(name = "created_at", nullable = false) private Instant createdAt;

    @PrePersist void onCreate() {
        if (id == null) id = UUID.randomUUID();
        if (createdAt == null) createdAt = Instant.now();
    }
}
