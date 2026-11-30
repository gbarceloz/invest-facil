package com.investfacil.api.content;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface LessonExerciseRepository extends JpaRepository<LessonExercise, UUID> {

    List<LessonExercise> findByLessonIdAndPublishedTrueOrderByDisplayOrderAsc(UUID lessonId);

    List<LessonExercise> findByLessonIdOrderByDisplayOrderAsc(UUID lessonId);

    Optional<LessonExercise> findByLessonIdAndSlug(UUID lessonId, String slug);

    long countByLessonId(UUID lessonId);
}
