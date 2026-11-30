package com.investfacil.api.goals;

import com.investfacil.api.common.security.CurrentUser;
import com.investfacil.api.goals.GoalDtos.CreateGoalRequest;
import com.investfacil.api.goals.GoalDtos.EntryRequest;
import com.investfacil.api.goals.GoalDtos.GoalDetail;
import com.investfacil.api.goals.GoalDtos.GoalSummary;
import com.investfacil.api.goals.GoalDtos.GoalView;
import com.investfacil.api.goals.GoalDtos.UpdateGoalRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/goals")
public class GoalController {

    private final GoalService goals;

    public GoalController(GoalService goals) {
        this.goals = goals;
    }

    @GetMapping
    public List<GoalView> list(@AuthenticationPrincipal CurrentUser principal) {
        return goals.list(principal.id());
    }

    @GetMapping("/summary")
    public GoalSummary summary(@AuthenticationPrincipal CurrentUser principal) {
        return goals.summary(principal.id());
    }

    @GetMapping("/{id}")
    public GoalDetail get(@AuthenticationPrincipal CurrentUser principal,
                          @PathVariable UUID id) {
        return goals.get(principal.id(), id);
    }

    @PostMapping
    public ResponseEntity<GoalView> create(@AuthenticationPrincipal CurrentUser principal,
                                           @Valid @RequestBody CreateGoalRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(goals.create(principal.id(), request));
    }

    @PatchMapping("/{id}")
    public GoalView update(@AuthenticationPrincipal CurrentUser principal,
                           @PathVariable UUID id,
                           @Valid @RequestBody UpdateGoalRequest request) {
        return goals.update(principal.id(), id, request);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@AuthenticationPrincipal CurrentUser principal,
                                       @PathVariable UUID id) {
        goals.delete(principal.id(), id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/{id}/entries")
    public List<GoalDtos.GoalEntryView> entries(@AuthenticationPrincipal CurrentUser principal,
                                                @PathVariable UUID id) {
        return goals.get(principal.id(), id).entries();
    }

    @PostMapping("/{id}/entries")
    public ResponseEntity<GoalView> addEntry(@AuthenticationPrincipal CurrentUser principal,
                                             @PathVariable UUID id,
                                             @Valid @RequestBody EntryRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(goals.addEntry(principal.id(), id, request));
    }
}
