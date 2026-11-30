package com.investfacil.api.progress;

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
public class UserConceptStatId implements Serializable {

    @Column(name = "user_id")
    private UUID userId;

    @Column(name = "concept_key", length = 80)
    private String conceptKey;
}
