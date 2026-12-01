package com.investfacil.api.fina;

import com.investfacil.api.common.error.BusinessException;
import com.investfacil.api.config.AppProperties;
import com.investfacil.api.notifications.PushNotificationService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Collections;
import java.util.List;
import java.util.UUID;

@Service
public class FinaService {

    private static final String DISCLAIMER =
            "A Fina é uma assistente educacional. Ela não executa ordens, não custodia "
                    + "valores, não garante rendimentos e não substitui uma recomendação "
                    + "profissional. Dados da carteira simulada não são patrimônio real.";

    private final FinaContextService contextService;
    private final FinaInsightService insightService;
    private final FinaConversationRepository conversations;
    private final FinaMessageRepository messages;
    private final FinaPreferenceService preferences;
    private final PushNotificationService push;
    private final FinaLlmRouter llm;
    private final AppProperties properties;

    public FinaService(FinaContextService contextService,
                       FinaInsightService insightService,
                       FinaConversationRepository conversations,
                       FinaMessageRepository messages,
                       FinaPreferenceService preferences,
                       PushNotificationService push,
                       FinaLlmRouter llm,
                       AppProperties properties) {
        this.contextService = contextService;
        this.insightService = insightService;
        this.conversations = conversations;
        this.messages = messages;
        this.preferences = preferences;
        this.push = push;
        this.llm = llm;
        this.properties = properties;
    }

    @Transactional
    public FinaDtos.Overview overview(UUID userId) {
        insightService.refresh(userId, false);
        FinaContext context = contextService.build(userId);
        FinaPreference preference = preferences.getOrCreate(userId);
        List<FinaDtos.ConversationView> conversationViews = conversations
                .findByUserIdAndArchivedFalseOrderByUpdatedAtDesc(userId).stream()
                .limit(10)
                .map(this::conversationView)
                .toList();
        return new FinaDtos.Overview(
                new FinaDtos.ProfileView(context.profile().hasProfile(), context.name(),
                        context.profile().declaredGoal(),
                        context.profile().financialSituation(),
                        context.profile().knowledgeLevel(),
                        context.profile().emergencyReserve(),
                        context.profile().highInterestDebt(),
                        context.profile().monthlySavingsGoalCents(),
                        context.profile().healthScore(),
                        context.profile().healthBand(),
                        context.profile().opportunity()),
                new FinaDtos.GoalsView(context.goals().total(),
                        context.goals().active(), context.goals().completed(),
                        context.goals().targetAmount(), context.goals().currentAmount(),
                        context.goals().progressPercent(),
                        context.goals().contributions90d(),
                        context.goals().contributed90d(),
                        context.goals().contributionMonths90d(),
                        context.goals().lastContributionAt(),
                        context.goals().consistent(),
                        context.goals().projectionBasis(),
                        context.goals().items().stream()
                                .map(goal -> new FinaDtos.GoalBrief(goal.id(), goal.title(),
                                        goal.category(), goal.targetAmount(),
                                        goal.currentAmount(), goal.progressPercent(),
                                        goal.status(), goal.targetDate(),
                                        goal.projectedCompletionDate()))
                                .toList()),
                new FinaDtos.PaperView(context.paper().portfolios(),
                        context.paper().positions(), context.paper().cash(),
                        context.paper().investedAtCost(), context.paper().equityAtCost(),
                        context.paper().topSymbol(), context.paper().topPercent(),
                        context.paper().orders90d(), context.paper().buys90d(),
                        context.paper().sells90d(), context.paper().buysAfterRise(),
                        context.paper().sellsAfterDrop(), context.paper().lastOrderAt(),
                        context.paper().basis()),
                new FinaDtos.LearningView(context.learning().totalLessons(),
                        context.learning().completedLessons(),
                        context.learning().percent(),
                        context.learning().nextLessonTitle(),
                        context.learning().nextLessonSlug(),
                        context.learning().mastered(),
                        context.learning().learning(),
                        context.learning().needsReview()),
                insightService.list(userId), (int) insightService.unread(userId),
                conversationViews,
                preferences.view(userId, push.isConfigured()),
                DISCLAIMER, Instant.now());
    }

    @Transactional(readOnly = true)
    public List<FinaDtos.ConversationView> conversations(UUID userId) {
        return conversations.findByUserIdAndArchivedFalseOrderByUpdatedAtDesc(userId)
                .stream().limit(30).map(this::conversationView).toList();
    }

    @Transactional(readOnly = true)
    public FinaDtos.ConversationDetail conversation(UUID userId, UUID conversationId) {
        FinaConversation conversation = requireConversation(userId, conversationId);
        List<FinaMessage> recent = messages
                .findTop20ByConversationIdOrderByCreatedAtDesc(conversationId);
        Collections.reverse(recent);
        return new FinaDtos.ConversationDetail(conversationView(conversation),
                recent.stream().map(this::messageView).toList());
    }

    @Transactional
    public void deleteConversation(UUID userId, UUID conversationId) {
        FinaConversation conversation = requireConversation(userId, conversationId);
        conversations.delete(conversation);
    }

    @Transactional
    public List<FinaDtos.InsightView> refreshInsights(UUID userId) {
        return insightService.refresh(userId, true);
    }

    @Transactional(readOnly = true)
    public List<FinaDtos.InsightView> insights(UUID userId) {
        return insightService.list(userId);
    }

    @Transactional
    public FinaDtos.InsightView markRead(UUID userId, UUID insightId) {
        return insightService.markRead(userId, insightId);
    }

    @Transactional
    public int markAllRead(UUID userId) {
        return insightService.markAllRead(userId);
    }

    @Transactional
    public FinaDtos.InsightView dismiss(UUID userId, UUID insightId) {
        return insightService.dismiss(userId, insightId);
    }

    @Transactional
    public FinaDtos.PreferencesView updatePreferences(
            UUID userId, FinaDtos.UpdatePreferencesRequest request) {
        preferences.update(userId, request);
        return preferences.view(userId, push.isConfigured());
    }

    @Transactional(readOnly = true)
    public FinaDtos.PreferencesView preferences(UUID userId) {
        return preferences.view(userId, push.isConfigured());
    }

    public FinaDtos.StatusView status() {
        return new FinaDtos.StatusView(properties.getFina().isEnabled(),
                llm.configured(), llm.modelName());
    }

    FinaConversation requireConversation(UUID userId, UUID conversationId) {
        return conversations.findByIdAndUserId(conversationId, userId)
                .orElseThrow(() -> BusinessException.notFound("Conversa não encontrada."));
    }

    FinaDtos.ConversationView conversationView(FinaConversation conversation) {
        return new FinaDtos.ConversationView(conversation.getId(),
                conversation.getTitle(), conversation.getCreatedAt(),
                conversation.getUpdatedAt(),
                (int) messages.countByConversationId(conversation.getId()));
    }

    FinaDtos.MessageView messageView(FinaMessage message) {
        String intent = message.getMetadata() != null
                && message.getMetadata().get("intent") instanceof String value
                ? value : null;
        return new FinaDtos.MessageView(message.getId(), message.getRole(),
                message.getContent(), message.getCreatedAt(), intent);
    }
}
