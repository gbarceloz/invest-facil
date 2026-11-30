package com.investfacil.api.fina;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface FinaPreferenceRepository extends JpaRepository<FinaPreference, UUID> {

    List<FinaPreference> findByProactiveInsightsTrue();
}
