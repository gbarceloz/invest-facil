package com.investfacil.api.content;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface UnitRepository extends JpaRepository<Unit, UUID> {

    List<Unit> findByModuleIdAndPublishedTrueOrderByDisplayOrderAsc(UUID moduleId);

    List<Unit> findByModuleIdOrderByDisplayOrderAsc(UUID moduleId);

    Optional<Unit> findByModuleIdAndSlug(UUID moduleId, String slug);
}
