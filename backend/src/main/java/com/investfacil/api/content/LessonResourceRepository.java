package com.investfacil.api.content;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface LessonResourceRepository extends JpaRepository<LessonResource, UUID> {

    List<LessonResource> findByLessonIdOrderByDisplayOrderAsc(UUID lessonId);

    Optional<LessonResource> findByLessonIdAndTitle(UUID lessonId, String title);

    long countByLessonId(UUID lessonId);
}
