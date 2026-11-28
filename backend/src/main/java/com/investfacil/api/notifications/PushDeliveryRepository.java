package com.investfacil.api.notifications;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface PushDeliveryRepository extends JpaRepository<PushDelivery, UUID> {

    boolean existsByUserIdAndDedupeKey(UUID userId, String dedupeKey);

    List<PushDelivery> findTop50ByStatusOrderByCreatedAtAsc(String status);
}
