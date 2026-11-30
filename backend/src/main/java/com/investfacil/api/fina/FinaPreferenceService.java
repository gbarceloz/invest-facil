package com.investfacil.api.fina;

import com.investfacil.api.common.error.BusinessException;
import com.investfacil.api.config.AppProperties;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.UUID;

@Service
public class FinaPreferenceService {

    private final FinaPreferenceRepository preferences;
    private final AppProperties properties;

    public FinaPreferenceService(FinaPreferenceRepository preferences,
                                 AppProperties properties) {
        this.preferences = preferences;
        this.properties = properties;
    }

    @Transactional
    public FinaPreference getOrCreate(UUID userId) {
        return preferences.findById(userId).orElseGet(() -> {
            FinaPreference created = new FinaPreference();
            created.setUserId(userId);
            created.setUpdatedAt(Instant.now());
            return preferences.save(created);
        });
    }

    @Transactional
    public FinaPreference update(UUID userId, FinaDtos.UpdatePreferencesRequest request) {
        FinaPreference value = getOrCreate(userId);
        if (request.proactiveInsights() != null) {
            value.setProactiveInsights(request.proactiveInsights());
        }
        if (request.pushEnabled() != null) {
            value.setPushEnabled(request.pushEnabled());
        }
        if (request.frequency() != null) {
            String frequency = request.frequency().trim().toUpperCase();
            if (!frequency.equals("DAILY") && !frequency.equals("WEEKLY")
                    && !frequency.equals("OFF")) {
                throw BusinessException.badRequest("INVALID_FINA_FREQUENCY",
                        "Frequência de insights inválida.");
            }
            value.setFrequency(frequency);
        }
        value.setUpdatedAt(Instant.now());
        return preferences.save(value);
    }

    public FinaDtos.PreferencesView view(UUID userId, boolean pushConfigured) {
        FinaPreference value = preferences.findById(userId).orElseGet(() -> {
            FinaPreference defaults = new FinaPreference();
            defaults.setUserId(userId);
            return defaults;
        });
        return new FinaDtos.PreferencesView(value.isProactiveInsights(),
                value.isPushEnabled(), value.getFrequency(), pushConfigured,
                Math.max(1, properties.getFina().getMaxInsightsPerWeek()));
    }
}
