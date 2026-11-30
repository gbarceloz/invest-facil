package com.investfacil.api.fina;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface FinaConversationRepository extends JpaRepository<FinaConversation, UUID> {

    List<FinaConversation> findByUserIdAndArchivedFalseOrderByUpdatedAtDesc(UUID userId);

    Optional<FinaConversation> findByIdAndUserId(UUID id, UUID userId);
}
