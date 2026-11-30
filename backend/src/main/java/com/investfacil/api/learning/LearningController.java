package com.investfacil.api.learning;

import com.investfacil.api.common.security.CurrentUser;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/learning")
public class LearningController {

    private final LearningDashboardService dashboard;
    private final LearningEventService events;
    private final PracticeService practice;

    public LearningController(LearningDashboardService dashboard, LearningEventService events,
                              PracticeService practice) {
        this.dashboard = dashboard;
        this.events = events;
        this.practice = practice;
    }

    @GetMapping("/dashboard")
    public LearningDtos.LearningDashboard dashboard(
            @AuthenticationPrincipal CurrentUser principal) {
        return dashboard.dashboard(principal.id());
    }

    @PostMapping("/events")
    public ResponseEntity<Void> event(@AuthenticationPrincipal CurrentUser principal,
                                      @Valid @RequestBody LearningDtos.LearningEventRequest request) {
        events.recordClientEvent(principal.id(), request);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/recommendations/{key}/snooze")
    public ResponseEntity<Void> snooze(@AuthenticationPrincipal CurrentUser principal,
                                       @PathVariable String key,
                                       @Valid @RequestBody LearningDtos.SnoozeRequest request) {
        dashboard.snooze(principal.id(), key, request.days());
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/lessons/{lessonId}/exercises/{slug}/complete")
    public com.investfacil.api.progress.ProgressDtos.PracticeCompleteResponse completePractice(
            @AuthenticationPrincipal CurrentUser principal,
            @PathVariable java.util.UUID lessonId,
            @PathVariable String slug,
            @Valid @RequestBody
            com.investfacil.api.progress.ProgressDtos.PracticeCompleteRequest request) {
        return practice.complete(principal.id(), lessonId, slug, request);
    }
}
