package com.investfacil.api.fina;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface FinaMessageRepository extends JpaRepository<FinaMessage, UUID> {

    List<FinaMessage> findTop20ByConversationIdOrderByCreatedAtDesc(UUID conversationId);

    List<FinaMessage> findTop12ByConversationIdOrderByCreatedAtDesc(UUID conversationId);

    List<FinaMessage> findTop12ByUserIdOrderByCreatedAtDesc(UUID userId);

    long countByConversationId(UUID conversationId);
}
