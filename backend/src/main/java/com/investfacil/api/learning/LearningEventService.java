package com.investfacil.api.learning;

import com.investfacil.api.common.error.BusinessException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

@Service
public class LearningEventService {

    public static final String LESSON_STARTED = "LESSON_STARTED";
    public static final String VIDEO_STARTED = "VIDEO_STARTED";
    public static final String VIDEO_PROGRESS = "VIDEO_PROGRESS";
    public static final String QUIZ_STARTED = "QUIZ_STARTED";
    public static final String QUIZ_SUBMITTED = "QUIZ_SUBMITTED";
    public static final String QUIZ_PASSED = "QUIZ_PASSED";
    public static final String LAB_STARTED = "LAB_STARTED";
    public static final String LAB_COMPLETED = "LAB_COMPLETED";
    public static final String LESSON_COMPLETED = "LESSON_COMPLETED";
    public static final String ONBOARDING_STARTED = "ONBOARDING_STARTED";
    public static final String ONBOARDING_COMPLETED = "ONBOARDING_COMPLETED";

    private static final Set<String> CLIENT_EVENTS = Set.of(
            LESSON_STARTED, VIDEO_STARTED, VIDEO_PROGRESS, QUIZ_STARTED, LAB_STARTED);

    private final LearningEventRepository events;

    public LearningEventService(LearningEventRepository events) {
        this.events = events;
    }

    /** Eventos aceitos do cliente; o servidor define o usuário e descarta metadados livres. */
    @Transactional
    public void recordClientEvent(UUID userId, LearningDtos.LearningEventRequest request) {
        String type = request.eventType() == null ? "" : request.eventType().trim().toUpperCase();
        if (!CLIENT_EVENTS.contains(type)) {
            throw BusinessException.badRequest("INVALID_EVENT",
                    "Evento de aprendizagem não permitido.");
        }
        String key = switch (type) {
            case LESSON_STARTED -> request.lessonId() == null ? null
                    : "lesson-started:" + request.lessonId();
            case VIDEO_STARTED -> request.lessonId() == null ? null
                    : "video-started:" + request.lessonId();
            case VIDEO_PROGRESS -> request.lessonId() == null ? null
                    : "video-progress:" + request.lessonId() + ":" + request.value();
            case QUIZ_STARTED -> request.lessonId() == null ? null
                    : "quiz-started:" + request.lessonId();
            case LAB_STARTED -> request.exerciseId() == null ? null
                    : "lab-started:" + request.exerciseId();
            default -> null;
        };
        record(userId, type, request.lessonId(), request.exerciseId(), request.conceptKey(),
                request.value(), key);
    }

    @Transactional
    public void record(UUID userId, String eventType, UUID lessonId, UUID exerciseId,
                       String conceptKey, Integer numericValue, String idempotencyKey) {
        if (idempotencyKey != null
                && events.findByUserIdAndIdempotencyKey(userId, idempotencyKey).isPresent()) {
            return;
        }
        LearningEvent event = new LearningEvent();
        event.setUserId(userId);
        event.setEventType(eventType);
        event.setLessonId(lessonId);
        event.setExerciseId(exerciseId);
        event.setConceptKey(conceptKey);
        event.setNumericValue(numericValue);
        event.setMetadata(Map.of());
        event.setOccurredAt(Instant.now());
        event.setIdempotencyKey(idempotencyKey);
        try {
            events.save(event);
        } catch (DataIntegrityViolationException ignored) {
            // Corrida idempotente: o índice único preserva um único evento.
        }
    }
}
