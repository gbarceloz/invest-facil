package com.investfacil.api.notifications;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "notification_preferences", schema = "investfacil")
@Getter
@Setter
@NoArgsConstructor
public class NotificationPreference {

    @Id
    @Column(name = "user_id")
    private UUID userId;

    @Column(nullable = false)
    private boolean achievements = true;

    @Column(name = "level_up", nullable = false)
    private boolean levelUp = true;

    @Column(name = "lesson_reminders", nullable = false)
    private boolean lessonReminders = false;

    @Column(name = "reminder_hour", nullable = false)
    private int reminderHour = 19;

    @Column(nullable = false, length = 64)
    private String timezone = "America/Sao_Paulo";

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();
}
