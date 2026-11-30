package com.investfacil.api.learning;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import lombok.AllArgsConstructor;
import lombok.EqualsAndHashCode;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.io.Serializable;
import java.util.UUID;

@Embeddable
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@EqualsAndHashCode
public class RecommendationDismissalId implements Serializable {

    @Column(name = "user_id")
    private UUID userId;

    @Column(name = "recommendation_key", length = 120)
    private String recommendationKey;
}
