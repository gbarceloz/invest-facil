package com.investfacil.api.learning;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface PracticeCompletionRepository extends JpaRepository<PracticeCompletion, UUID> {

    boolean existsByUserIdAndExerciseId(UUID userId, UUID exerciseId);

    boolean existsByUserIdAndLessonId(UUID userId, UUID lessonId);

    List<PracticeCompletion> findByUserIdOrderByCompletedAtDesc(UUID userId);

    List<PracticeCompletion> findByUserIdAndLessonIdOrderByCompletedAtDesc(UUID userId,
                                                                           UUID lessonId);

    long countByUserId(UUID userId);
}
