package com.investfacil.api.fina;

import com.investfacil.api.common.error.BusinessException;
import com.investfacil.api.config.AppProperties;
import com.investfacil.api.notifications.PushNotificationService;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;

@Service
public class FinaInsightService {

    private final FinaContextService contextService;
    private final FinaAnalysisService analysis;
    private final FinaInsightRepository insights;
    private final FinaPreferenceService preferences;
    private final PushNotificationService push;
    private final AppProperties properties;

    public FinaInsightService(FinaContextService contextService,
                              FinaAnalysisService analysis,
                              FinaInsightRepository insights,
                              FinaPreferenceService preferences,
                              PushNotificationService push,
                              AppProperties properties) {
        this.contextService = contextService;
        this.analysis = analysis;
        this.insights = insights;
        this.preferences = preferences;
        this.push = push;
        this.properties = properties;
    }

    @Transactional
    public List<FinaDtos.InsightView> refresh(UUID userId, boolean allowPush) {
        return refresh(userId, allowPush, FinaInsightPeriod.MONTHLY);
    }

    @Transactional
    public List<FinaDtos.InsightView> refresh(UUID userId, boolean allowPush,
                                              FinaInsightPeriod period) {
        FinaPreference preference = preferences.getOrCreate(userId);
        if (!preference.isProactiveInsights()) {
            return list(userId);
        }
        FinaContext context = contextService.build(userId);
        List<FinaInsightDraft> drafts = analysis.analyze(context, period);
        List<FinaInsight> created = new ArrayList<>();
        for (FinaInsightDraft draft : drafts) {
            if (insights.existsByUserIdAndDedupeKey(userId, draft.dedupeKey())) {
                continue;
            }
            FinaInsight insight = new FinaInsight();
            insight.setUserId(userId);
            insight.setKind(draft.kind());
            insight.setSeverity(draft.severity());
            insight.setTitle(draft.title());
            insight.setBody(draft.body());
            insight.setEvidence(draft.evidence());
            insight.setDedupeKey(draft.dedupeKey());
            insight.setPeriodStart(draft.periodStart());
            insight.setPeriodEnd(draft.periodEnd());
            insight.setStatus("NEW");
            insight.setGeneratedAt(Instant.now());
            try {
                created.add(insights.save(insight));
            } catch (DataIntegrityViolationException ignored) {
                // Outra requisição gerou o mesmo insight; a unique deduplica.
            }
        }

        if (allowPush && period != FinaInsightPeriod.DAILY
                && preference.isPushEnabled() && !created.isEmpty()) {
            maybePush(userId, created);
        }
        return list(userId);
    }

    @Transactional(readOnly = true)
    public List<FinaDtos.InsightView> list(UUID userId) {
        return insights.findTop20ByUserIdOrderByGeneratedAtDesc(userId).stream()
                .map(this::view)
                .toList();
    }

    @Transactional(readOnly = true)
    public long unread(UUID userId) {
        return insights.countByUserIdAndStatus(userId, "NEW");
    }

    @Transactional
    public FinaDtos.InsightView markRead(UUID userId, UUID insightId) {
        FinaInsight insight = insights.findByIdAndUserId(insightId, userId)
                .orElseThrow(() -> BusinessException.notFound("Insight não encontrado."));
        if ("NEW".equals(insight.getStatus())) {
            insight.setStatus("READ");
            insight.setReadAt(Instant.now());
            insights.save(insight);
        }
        return view(insight);
    }

    @Transactional
    public int markAllRead(UUID userId) {
        List<FinaInsight> unread = insights
                .findByUserIdAndStatusOrderByGeneratedAtDesc(userId, "NEW");
        Instant now = Instant.now();
        for (FinaInsight insight : unread) {
            insight.setStatus("READ");
            insight.setReadAt(now);
        }
        insights.saveAll(unread);
        return unread.size();
    }

    @Transactional
    public FinaDtos.InsightView dismiss(UUID userId, UUID insightId) {
        FinaInsight insight = insights.findByIdAndUserId(insightId, userId)
                .orElseThrow(() -> BusinessException.notFound("Insight não encontrado."));
        insight.setStatus("DISMISSED");
        insights.save(insight);
        return view(insight);
    }

    private void maybePush(UUID userId, List<FinaInsight> created) {
        Instant since = Instant.now().minus(7, ChronoUnit.DAYS);
        long pushed = insights.countByUserIdAndPushedAtIsNotNullAndGeneratedAtAfter(userId, since);
        int max = Math.max(1, properties.getFina().getMaxInsightsPerWeek());
        if (pushed >= max) return;
        FinaInsight candidate = created.stream()
                .filter(item -> !"INFO".equals(item.getSeverity()))
                .max(Comparator.comparingInt((FinaInsight item) -> severityRank(item.getSeverity())))
                .orElse(null);
        if (candidate == null) return;
        boolean queued = push.finaInsight(userId, candidate.getDedupeKey(),
                candidate.getTitle(), candidate.getBody(),
                "{\"route\":\"/fina\",\"insightId\":\"" + candidate.getId() + "\"}");
        if (queued) {
            candidate.setPushedAt(Instant.now());
            insights.save(candidate);
        }
    }

    private int severityRank(String severity) {
        return switch (severity) {
            case "ATTENTION" -> 3;
            case "POSITIVE" -> 2;
            default -> 1;
        };
    }

    public FinaDtos.InsightView view(FinaInsight insight) {
        return new FinaDtos.InsightView(insight.getId(), insight.getKind(),
                insight.getSeverity(), insight.getTitle(), insight.getBody(),
                insight.getEvidence(), insight.getGeneratedAt(), insight.getReadAt(),
                insight.getStatus());
    }
}
