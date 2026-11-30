package com.investfacil.api.learning;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface LearningEventRepository extends JpaRepository<LearningEvent, UUID> {

    List<LearningEvent> findTop20ByUserIdOrderByOccurredAtDesc(UUID userId);

    Optional<LearningEvent> findByUserIdAndIdempotencyKey(UUID userId, String idempotencyKey);

    long countByEventType(String eventType);

    long countByEventTypeAndOccurredAtAfter(String eventType, Instant after);

    long countByOccurredAtAfter(Instant after);

    @Query("select count(distinct e.userId) from LearningEvent e where e.eventType = :type")
    long distinctUsers(@Param("type") String type);

    @Query("select count(distinct e.userId) from LearningEvent e "
            + "where e.eventType = :type and e.occurredAt >= :after")
    long distinctUsersSince(@Param("type") String type, @Param("after") Instant after);

    @Query("select e.eventType, count(e) from LearningEvent e "
            + "where e.occurredAt >= :after group by e.eventType order by count(e) desc")
    List<Object[]> countsSince(@Param("after") Instant after);

    @Query("select count(e) from LearningEvent e where e.userId = :userId and e.eventType = :type")
    long countByUserAndType(@Param("userId") UUID userId, @Param("type") String type);
}
