package com.investfacil.api.learning;

import com.investfacil.api.content.ContentAdminDtos;
import com.investfacil.api.users.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;

@Service
public class AnalyticsService {

    private final LearningEventRepository events;
    private final UserRepository users;

    public AnalyticsService(LearningEventRepository events, UserRepository users) {
        this.events = events;
        this.users = users;
    }

    @Transactional(readOnly = true)
    public ContentAdminDtos.AdminAnalyticsView overview() {
        Instant now = Instant.now();
        Instant sevenDays = now.minus(7, ChronoUnit.DAYS);
        Instant thirtyDays = now.minus(30, ChronoUnit.DAYS);
        long started = events.distinctUsers(LearningEventService.ONBOARDING_STARTED);
        long completed = events.distinctUsers(LearningEventService.ONBOARDING_COMPLETED);
        long firstLessonStarted = events.distinctUsers(LearningEventService.LESSON_STARTED);
        long firstLessonCompleted = events.distinctUsers(LearningEventService.LESSON_COMPLETED);
        long quizUsers = events.distinctUsers(LearningEventService.QUIZ_SUBMITTED);
        List<ContentAdminDtos.FunnelStep> funnel = new ArrayList<>();
        funnel.add(step("onboarding_started", "Iniciou onboarding", started, started));
        funnel.add(step("onboarding_completed", "Concluiu onboarding", completed, started));
        funnel.add(step("lesson_started", "Iniciou a primeira aula", firstLessonStarted, started));
        funnel.add(step("lesson_completed", "Concluiu a primeira aula", firstLessonCompleted, started));
        funnel.add(step("quiz_submitted", "Respondeu um quiz", quizUsers, started));

        List<ContentAdminDtos.EventCount> topEvents = events.countsSince(thirtyDays).stream()
                .limit(8)
                .map(row -> new ContentAdminDtos.EventCount((String) row[0], (Long) row[1]))
                .toList();

        return new ContentAdminDtos.AdminAnalyticsView(
                (int) users.countByDeletedAtIsNull(),
                (int) events.distinctUsersSince(LearningEventService.LESSON_STARTED, sevenDays),
                events.countByEventType(LearningEventService.ONBOARDING_STARTED),
                events.countByEventType(LearningEventService.ONBOARDING_COMPLETED),
                events.countByEventType(LearningEventService.LESSON_STARTED),
                events.countByEventType(LearningEventService.LESSON_COMPLETED),
                events.countByEventType(LearningEventService.LESSON_COMPLETED),
                events.countByEventType(LearningEventService.QUIZ_SUBMITTED),
                events.countByEventType(LearningEventService.LAB_COMPLETED),
                events.countByOccurredAtAfter(sevenDays),
                funnel, topEvents);
    }

    private static ContentAdminDtos.FunnelStep step(String key, String label, long count,
                                                    long base) {
        int percent = base <= 0 ? 0 : (int) Math.round(count * 100.0 / base);
        return new ContentAdminDtos.FunnelStep(key, label, count, Math.min(100, percent));
    }
}
