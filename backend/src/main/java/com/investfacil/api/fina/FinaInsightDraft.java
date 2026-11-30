package com.investfacil.api.fina;

import java.time.LocalDate;
import java.util.Map;

public record FinaInsightDraft(
        String kind,
        String severity,
        String title,
        String body,
        Map<String, Object> evidence,
        String dedupeKey,
        LocalDate periodStart,
        LocalDate periodEnd
) {
}
