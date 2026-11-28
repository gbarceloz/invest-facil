package com.investfacil.api.notifications;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.UUID;

public final class NotificationDtos {

    private NotificationDtos() {
    }

    public record RegisterDeviceRequest(
            @NotBlank @Size(max = 4096) String token,
            @NotBlank @Size(max = 16) String provider,
            @Size(max = 16) String platform,
            @Size(max = 128) String deviceId,
            @Size(max = 32) String appVersion,
            @Size(max = 16) String locale) {
    }

    public record DeviceView(
            UUID id,
            String provider,
            String platform,
            boolean enabled,
            Instant createdAt,
            Instant updatedAt) {
    }

    public record PreferencesView(
            boolean achievements,
            boolean levelUp,
            boolean lessonReminders,
            int reminderHour,
            String timezone,
            boolean pushConfigured) {
    }

    public record UpdatePreferencesRequest(
            Boolean achievements,
            Boolean levelUp,
            Boolean lessonReminders,
            @Min(0) @Max(23) Integer reminderHour,
            @Size(max = 64) String timezone) {
    }

    public record TestPushResponse(boolean queued, String message) {
    }
}
