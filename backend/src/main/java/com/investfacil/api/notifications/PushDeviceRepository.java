package com.investfacil.api.notifications;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface PushDeviceRepository extends JpaRepository<PushDevice, UUID> {

    Optional<PushDevice> findByProviderAndTokenHash(String provider, String tokenHash);

    Optional<PushDevice> findByIdAndUserId(UUID id, UUID userId);

    List<PushDevice> findByUserIdAndEnabledTrueAndRevokedAtIsNull(UUID userId);

    List<PushDevice> findByUserId(UUID userId);

    long countByUserIdAndEnabledTrueAndRevokedAtIsNull(UUID userId);
}
