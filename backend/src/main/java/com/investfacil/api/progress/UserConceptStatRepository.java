package com.investfacil.api.progress;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

public interface UserConceptStatRepository extends JpaRepository<UserConceptStat, UserConceptStatId> {

    List<UserConceptStat> findByIdUserIdOrderByLastSeenDesc(UUID userId);

    @Modifying
    @Transactional
    @Query(value = """
            INSERT INTO investfacil.user_concept_stats AS s
                (user_id, concept_key, attempts, correct, last_correct, last_seen)
            VALUES (:userId, :conceptKey, 1, CASE WHEN :correct THEN 1 ELSE 0 END, :correct, now())
            ON CONFLICT (user_id, concept_key) DO UPDATE
               SET attempts = s.attempts + 1,
                   correct = s.correct + CASE WHEN :correct THEN 1 ELSE 0 END,
                   last_correct = :correct,
                   last_seen = now()
            """, nativeQuery = true)
    int recordAnswer(@Param("userId") UUID userId,
                     @Param("conceptKey") String conceptKey,
                     @Param("correct") boolean correct);
}
