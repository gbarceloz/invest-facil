package com.investfacil.api.notifications;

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

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/notifications")
public class NotificationController {

    private final PushNotificationService push;

    public NotificationController(PushNotificationService push) {
        this.push = push;
    }

    @PostMapping("/devices")
    @ResponseStatus(HttpStatus.CREATED)
    public NotificationDtos.DeviceView registerDevice(
            @AuthenticationPrincipal CurrentUser principal,
            @Valid @RequestBody NotificationDtos.RegisterDeviceRequest request) {
        return push.register(principal.id(), request);
    }

    @DeleteMapping("/devices/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void revoke(@AuthenticationPrincipal CurrentUser principal,
                       @PathVariable UUID id) {
        push.revoke(principal.id(), id);
    }

    @GetMapping("/preferences")
    public NotificationDtos.PreferencesView preferences(
            @AuthenticationPrincipal CurrentUser principal) {
        return push.preferences(principal.id());
    }

    @PutMapping("/preferences")
    public NotificationDtos.PreferencesView updatePreferences(
            @AuthenticationPrincipal CurrentUser principal,
            @Valid @RequestBody NotificationDtos.UpdatePreferencesRequest request) {
        return push.updatePreferences(principal.id(), request);
    }

    @PostMapping("/test")
    public NotificationDtos.TestPushResponse test(
            @AuthenticationPrincipal CurrentUser principal) {
        return push.test(principal.id());
    }
}
