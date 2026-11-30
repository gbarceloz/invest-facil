package com.investfacil.api.fina;

import com.investfacil.api.common.security.CurrentUser;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/fina")
public class FinaController {

    private final FinaService fina;
    private final FinaChatService chat;

    public FinaController(FinaService fina, FinaChatService chat) {
        this.fina = fina;
        this.chat = chat;
    }

    @GetMapping("/status")
    public FinaDtos.StatusView status() {
        return fina.status();
    }

    @GetMapping("/overview")
    public FinaDtos.Overview overview(@AuthenticationPrincipal CurrentUser principal) {
        return fina.overview(principal.id());
    }

    @GetMapping("/conversations")
    public List<FinaDtos.ConversationView> conversations(
            @AuthenticationPrincipal CurrentUser principal) {
        return fina.conversations(principal.id());
    }

    @GetMapping("/conversations/{id}")
    public FinaDtos.ConversationDetail conversation(
            @AuthenticationPrincipal CurrentUser principal,
            @PathVariable UUID id) {
        return fina.conversation(principal.id(), id);
    }

    @DeleteMapping("/conversations/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteConversation(@AuthenticationPrincipal CurrentUser principal,
                                   @PathVariable UUID id) {
        fina.deleteConversation(principal.id(), id);
    }

    @PostMapping("/chat")
    public FinaDtos.ChatResponse send(@AuthenticationPrincipal CurrentUser principal,
                                      @Valid @RequestBody FinaDtos.ChatRequest request) {
        return chat.send(principal.id(), request);
    }

    @GetMapping("/insights")
    public List<FinaDtos.InsightView> insights(
            @AuthenticationPrincipal CurrentUser principal) {
        return fina.insights(principal.id());
    }

    @PostMapping("/insights/refresh")
    public FinaDtos.RefreshResponse refresh(
            @AuthenticationPrincipal CurrentUser principal) {
        List<FinaDtos.InsightView> list = fina.refreshInsights(principal.id());
        int unread = (int) list.stream()
                .filter(item -> "NEW".equals(item.status())).count();
        return new FinaDtos.RefreshResponse(list, unread);
    }

    @PostMapping("/insights/{id}/read")
    public FinaDtos.InsightView markRead(@AuthenticationPrincipal CurrentUser principal,
                                         @PathVariable UUID id) {
        return fina.markRead(principal.id(), id);
    }

    @PostMapping("/insights/read-all")
    public Map<String, Integer> markAllRead(
            @AuthenticationPrincipal CurrentUser principal) {
        return Map.of("marked", fina.markAllRead(principal.id()));
    }

    @PostMapping("/insights/{id}/dismiss")
    public FinaDtos.InsightView dismiss(@AuthenticationPrincipal CurrentUser principal,
                                        @PathVariable UUID id) {
        return fina.dismiss(principal.id(), id);
    }

    @GetMapping("/preferences")
    public FinaDtos.PreferencesView preferences(
            @AuthenticationPrincipal CurrentUser principal) {
        return fina.preferences(principal.id());
    }

    @PutMapping("/preferences")
    public FinaDtos.PreferencesView updatePreferences(
            @AuthenticationPrincipal CurrentUser principal,
            @Valid @RequestBody FinaDtos.UpdatePreferencesRequest request) {
        return fina.updatePreferences(principal.id(), request);
    }
}
