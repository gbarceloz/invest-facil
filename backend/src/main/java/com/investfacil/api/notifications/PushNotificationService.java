package com.investfacil.api.notifications;

import com.investfacil.api.common.error.BusinessException;
import com.investfacil.api.config.AppProperties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.HexFormat;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

@Service
public class PushNotificationService {

    private static final Logger log = LoggerFactory.getLogger(PushNotificationService.class);
    private static final int MAX_ATTEMPTS = 8;

    private final PushDeviceRepository devices;
    private final NotificationPreferenceRepository preferences;
    private final PushDeliveryRepository deliveries;
    private final List<PushSender> senders;
    private final AppProperties properties;

    public PushNotificationService(PushDeviceRepository devices,
                                   NotificationPreferenceRepository preferences,
                                   PushDeliveryRepository deliveries,
                                   List<PushSender> senders,
                                   AppProperties properties) {
        this.devices = devices;
        this.preferences = preferences;
        this.deliveries = deliveries;
        this.senders = senders;
        this.properties = properties;
    }

    @Transactional
    public NotificationDtos.DeviceView register(UUID userId,
                                                NotificationDtos.RegisterDeviceRequest request) {
        String provider = request.provider().trim().toUpperCase(Locale.ROOT);
        if (!provider.equals("EXPO") && !provider.equals("FCM")) {
            throw BusinessException.badRequest("INVALID_PROVIDER",
                    "Provedor de push inválido.");
        }
        String platform = request.platform() == null || request.platform().isBlank()
                ? "ANDROID" : request.platform().trim().toUpperCase(Locale.ROOT);
        if (!platform.equals("ANDROID") && !platform.equals("IOS")) {
            throw BusinessException.badRequest("INVALID_PLATFORM", "Plataforma inválida.");
        }
        String token = request.token().trim();
        String hash = sha256(token);
        PushDevice device = devices.findByProviderAndTokenHash(provider, hash)
                .orElseGet(PushDevice::new);
        device.setUserId(userId);
        device.setProvider(provider);
        device.setPlatform(platform);
        device.setToken(token);
        device.setTokenHash(hash);
        device.setDeviceId(request.deviceId());
        device.setAppVersion(request.appVersion());
        device.setLocale(request.locale());
        device.setEnabled(true);
        device.setRevokedAt(null);
        device.setLastSeenAt(Instant.now());
        PushDevice saved = devices.save(device);
        log.info("Push device registered for user {} provider {}", userId, provider);
        return view(saved);
    }

    @Transactional
    public void revoke(UUID userId, UUID deviceId) {
        PushDevice device = devices.findByIdAndUserId(deviceId, userId)
                .orElseThrow(() -> BusinessException.notFound("Dispositivo não encontrado."));
        device.setEnabled(false);
        device.setRevokedAt(Instant.now());
        devices.save(device);
    }

    @Transactional(readOnly = true)
    public NotificationDtos.PreferencesView preferences(UUID userId) {
        NotificationPreference value = preferences.findById(userId)
                .orElseGet(() -> defaults(userId));
        return new NotificationDtos.PreferencesView(
                value.isAchievements(), value.isLevelUp(), value.isLessonReminders(),
                value.getReminderHour(), value.getTimezone(), anySenderConfigured());
    }

    @Transactional
    public NotificationDtos.PreferencesView updatePreferences(
            UUID userId, NotificationDtos.UpdatePreferencesRequest request) {
        NotificationPreference value = preferences.findById(userId)
                .orElseGet(() -> defaults(userId));
        if (request.achievements() != null) value.setAchievements(request.achievements());
        if (request.levelUp() != null) value.setLevelUp(request.levelUp());
        if (request.lessonReminders() != null) value.setLessonReminders(request.lessonReminders());
        if (request.reminderHour() != null) value.setReminderHour(request.reminderHour());
        if (request.timezone() != null && !request.timezone().isBlank()) {
            String timezone = request.timezone().trim();
            try {
                ZoneId.of(timezone);
            } catch (RuntimeException ex) {
                throw BusinessException.badRequest("INVALID_TIMEZONE", "Fuso horário inválido.");
            }
            value.setTimezone(timezone);
        }
        value.setUpdatedAt(Instant.now());
        preferences.save(value);
        return new NotificationDtos.PreferencesView(
                value.isAchievements(), value.isLevelUp(), value.isLessonReminders(),
                value.getReminderHour(), value.getTimezone(), anySenderConfigured());
    }

    @Transactional
    public NotificationDtos.TestPushResponse test(UUID userId) {
        if (devices.findByUserIdAndEnabledTrueAndRevokedAtIsNull(userId).isEmpty()) {
            throw BusinessException.badRequest("NO_PUSH_DEVICE",
                    "Ative as notificações neste aparelho antes de testar.");
        }
        if (!anySenderConfigured()) {
            throw BusinessException.unavailable(
                    "Push não configurado no servidor. Faltam credenciais do provedor.");
        }
        enqueue(userId, "TEST", "test:" + Instant.now().toEpochMilli(),
                "Notificações ativas", "Você receberá novidades importantes do seu aprendizado.",
                "{\"route\":\"/progresso\"}");
        return new NotificationDtos.TestPushResponse(true, "Notificação de teste enfileirada.");
    }

    @Transactional
    public void achievement(UUID userId, String code, String name) {
        NotificationPreference pref = preferences.findById(userId).orElseGet(() -> defaults(userId));
        if (!pref.isAchievements()) return;
        enqueue(userId, "ACHIEVEMENT", "achievement:" + code,
                "Conquista desbloqueada", name,
                "{\"route\":\"/progresso\"}");
    }

    @Transactional
    public void levelUp(UUID userId, String levelName) {
        NotificationPreference pref = preferences.findById(userId).orElseGet(() -> defaults(userId));
        if (!pref.isLevelUp()) return;
        enqueue(userId, "LEVEL_UP", "level:" + levelName,
                "Novo nível", "Você chegou ao nível " + levelName + ".",
                "{\"route\":\"/progresso\"}");
    }

    @Transactional
    public void reminder(UUID userId) {
        NotificationPreference pref = preferences.findById(userId).orElseGet(() -> defaults(userId));
        if (!pref.isLessonReminders()) return;
        String today = LocalDate.now(ZoneId.of(pref.getTimezone())).toString();
        enqueue(userId, "REMINDER", "reminder:" + today,
                "Sua missão de hoje",
                "Reserve alguns minutos para avançar na sua trilha.",
                "{\"route\":\"/aprender\"}");
    }

    /**
     * Enfileira um insight da Fina. A decisão de gerar/notificar já foi tomada
     * pelo serviço da Fina; aqui só há deduplicação e entrega.
     */
    @Transactional
    public boolean finaInsight(UUID userId, String dedupeKey, String title,
                               String body, String data) {
        return enqueue(userId, "FINA_INSIGHT", dedupeKey, title, body, data);
    }

    /**
     * Executado de hora em hora. Cada usuário recebe no máximo um lembrete por
     * dia local, graças à chave de deduplicação.
     */
    @Transactional
    public void sendDueReminders() {
        Instant now = Instant.now();
        for (NotificationPreference pref : preferences.findAll()) {
            if (!pref.isLessonReminders()) continue;
            int localHour;
            try {
                localHour = now.atZone(ZoneId.of(pref.getTimezone())).getHour();
            } catch (RuntimeException ex) {
                continue;
            }
            if (localHour == pref.getReminderHour()) {
                reminder(pref.getUserId());
            }
        }
    }

    private boolean enqueue(UUID userId, String kind, String dedupeKey,
                            String title, String body, String data) {
        if (devices.countByUserIdAndEnabledTrueAndRevokedAtIsNull(userId) == 0) return false;
        if (deliveries.existsByUserIdAndDedupeKey(userId, dedupeKey)) return false;
        PushDelivery delivery = new PushDelivery();
        delivery.setUserId(userId);
        delivery.setKind(kind);
        delivery.setDedupeKey(dedupeKey);
        delivery.setTitle(title);
        delivery.setBody(body);
        delivery.setData(data);
        try {
            deliveries.save(delivery);
            return true;
        } catch (DataIntegrityViolationException ignored) {
            // Corrida entre duas requisições: a constraint unique deduplica.
            return false;
        }
    }

    @Transactional
    public void deliverPending() {
        List<PushDelivery> pending = deliveries.findTop50ByStatusOrderByCreatedAtAsc("PENDING");
        for (PushDelivery delivery : pending) {
            deliver(delivery);
        }
    }

    private void deliver(PushDelivery delivery) {
        if (delivery.getDeviceId() == null) {
            List<PushDevice> candidates =
                    devices.findByUserIdAndEnabledTrueAndRevokedAtIsNull(delivery.getUserId());
            if (candidates.isEmpty()) {
                fail(delivery, "Nenhum dispositivo ativo.");
                return;
            }
            delivery.setDeviceId(candidates.get(0).getId());
        }
        PushDevice device = devices.findById(delivery.getDeviceId()).orElse(null);
        if (device == null || !device.isEnabled() || device.getRevokedAt() != null) {
            fail(delivery, "Dispositivo revogado.");
            return;
        }
        PushSender sender = senders.stream()
                .filter(candidate -> candidate.provider().equals(device.getProvider()))
                .findFirst()
                .orElse(null);
        if (sender == null || !sender.isConfigured()) {
            // Mantém PENDING para uma configuração futura; após MAX_ATTEMPTS falha.
            delivery.setAttempts(delivery.getAttempts() + 1);
            delivery.setLastError("Provedor " + device.getProvider() + " não configurado.");
            if (delivery.getAttempts() >= MAX_ATTEMPTS) delivery.setStatus("FAILED");
            deliveries.save(delivery);
            return;
        }
        try {
            sender.send(device, delivery);
            delivery.setStatus("SENT");
            delivery.setSentAt(Instant.now());
            delivery.setLastError(null);
        } catch (RuntimeException ex) {
            delivery.setAttempts(delivery.getAttempts() + 1);
            delivery.setLastError(safeMessage(ex, device.getToken()));
            if (delivery.getAttempts() >= MAX_ATTEMPTS) delivery.setStatus("FAILED");
        }
        deliveries.save(delivery);
    }

    private void fail(PushDelivery delivery, String message) {
        delivery.setStatus("FAILED");
        delivery.setAttempts(delivery.getAttempts() + 1);
        delivery.setLastError(message);
        deliveries.save(delivery);
    }

    private boolean anySenderConfigured() {
        return properties.getPush().isEnabled()
                && senders.stream().anyMatch(PushSender::isConfigured);
    }

    public boolean isConfigured() {
        return anySenderConfigured();
    }

    private NotificationPreference defaults(UUID userId) {
        NotificationPreference value = new NotificationPreference();
        value.setUserId(userId);
        return value;
    }

    private static String sha256(String value) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256")
                    .digest(value.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (Exception ex) {
            throw new IllegalStateException("SHA-256 indisponível.", ex);
        }
    }

    private static String safeMessage(RuntimeException ex, String token) {
        String message = ex.getMessage();
        if (message == null || message.isBlank()) return "Falha de entrega.";
        // Nunca persistir/logar o token completo em erro de provedor.
        if (token != null && !token.isBlank()) {
            message = message.replace(token, "[token-redacted]");
        }
        return message.length() > 280 ? message.substring(0, 280) : message;
    }

    private static NotificationDtos.DeviceView view(PushDevice device) {
        return new NotificationDtos.DeviceView(device.getId(), device.getProvider(),
                device.getPlatform(), device.isEnabled(), device.getCreatedAt(),
                device.getUpdatedAt());
    }
}
