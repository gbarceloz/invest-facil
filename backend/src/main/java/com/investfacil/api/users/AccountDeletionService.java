package com.investfacil.api.users;

import com.investfacil.api.auth.AuthAuditService;
import com.investfacil.api.auth.AuthService;
import com.investfacil.api.auth.EmailTokenRepository;
import com.investfacil.api.auth.EmailTokenType;
import com.investfacil.api.common.error.BusinessException;
import com.investfacil.api.notifications.PushDevice;
import com.investfacil.api.notifications.PushDeviceRepository;
import com.investfacil.api.onboarding.OnboardingProfile;
import com.investfacil.api.onboarding.OnboardingProfileRepository;
import com.investfacil.api.onboarding.OnboardingTypes.EmergencyReserve;
import com.investfacil.api.onboarding.OnboardingTypes.FinancialSituation;
import com.investfacil.api.onboarding.OnboardingTypes.Goal;
import com.investfacil.api.onboarding.OnboardingTypes.HighInterestDebt;
import com.investfacil.api.onboarding.OnboardingTypes.KnowledgeLevel;
import com.investfacil.api.onboarding.OnboardingTypes.LearningPreference;
import com.investfacil.api.simulator.Simulation;
import com.investfacil.api.simulator.SimulationRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

/**
 * Exclusão de conta com anonimização. Não apaga o histórico de aprendizagem:
 * progresso, XP e quizzes permanecem pseudonimizados para preservar integridade
 * e métricas agregadas. Dados pessoais/financeiros editáveis são apagados ou
 * substituídos por valores neutros; tokens e dispositivos são revogados.
 */
@Service
public class AccountDeletionService {

    private final UserRepository users;
    private final PasswordEncoder passwords;
    private final AuthService auth;
    private final EmailTokenRepository emailTokens;
    private final UserAvatarService avatars;
    private final PushDeviceRepository pushDevices;
    private final OnboardingProfileRepository onboarding;
    private final SimulationRepository simulations;
    private final AuthAuditService audit;

    public AccountDeletionService(UserRepository users,
                                  PasswordEncoder passwords,
                                  AuthService auth,
                                  EmailTokenRepository emailTokens,
                                  UserAvatarService avatars,
                                  PushDeviceRepository pushDevices,
                                  OnboardingProfileRepository onboarding,
                                  SimulationRepository simulations,
                                  AuthAuditService audit) {
        this.users = users;
        this.passwords = passwords;
        this.auth = auth;
        this.emailTokens = emailTokens;
        this.avatars = avatars;
        this.pushDevices = pushDevices;
        this.onboarding = onboarding;
        this.simulations = simulations;
        this.audit = audit;
    }

    @Transactional
    public void delete(UUID userId, String rawPassword, String confirmation) {
        if (!"EXCLUIR".equals(confirmation == null ? null : confirmation.trim())) {
            throw BusinessException.badRequest("ACCOUNT_DELETE_CONFIRMATION",
                    "Digite EXCLUIR para confirmar a remoção da conta.");
        }

        User user = users.findByIdForUpdate(userId)
                .orElseThrow(() -> BusinessException.notFound("Usuário não encontrado."));
        if (user.getDeletedAt() != null) {
            return;
        }
        boolean googleAccount = user.getGoogleSub() != null;
        if (!googleAccount
                && (rawPassword == null || rawPassword.isBlank()
                || !passwords.matches(rawPassword, user.getPasswordHash()))) {
            throw BusinessException.unauthorized("Senha inválida. A conta não foi excluída.");
        }

        Instant now = Instant.now();

        // Sessões e tokens de e-mail deixam de funcionar imediatamente.
        auth.revokeAllSessions(userId);
        emailTokens.invalidateUnused(userId, EmailTokenType.EMAIL_VERIFY, now);
        emailTokens.invalidateUnused(userId, EmailTokenType.PASSWORD_RESET, now);

        // Avatar e dispositivos de push são removidos/revogados.
        avatars.delete(userId);
        List<PushDevice> devices = pushDevices.findByUserId(userId);
        for (PushDevice device : devices) {
            device.setEnabled(false);
            device.setRevokedAt(now);
            device.setUpdatedAt(now);
        }
        if (!devices.isEmpty()) {
            pushDevices.saveAll(devices);
        }

        // Preferências financeiras do onboarding são zeradas; o histórico de
        // aprendizagem (XP, progresso, quizzes) permanece pseudonimizado.
        onboarding.findById(userId).ifPresent(profile -> scrubOnboarding(profile, now));
        simulations.findByUserIdOrderByCreatedAtDesc(userId).forEach(sim -> scrubSimulation(sim));

        // A linha de users permanece para preservar FKs e histórico agregado,
        // mas sem nome, e-mail, senha, Google, MFA ou avatar utilizáveis.
        user.setEmail("deleted+" + userId + "@anon.invalid");
        user.setName("Conta removida");
        user.setPasswordHash(passwords.encode(UUID.randomUUID().toString()));
        user.setGoogleSub(null);
        user.setAvatarUrl(null);
        user.setAvatarUpdatedAt(null);
        user.setMfaEnabled(false);
        user.setMfaSecret(null);
        user.setMfaLastCounter(null);
        user.setVerified(false);
        user.setFailedLoginAttempts(0);
        user.setLockedUntil(null);
        user.setTimezone("America/Sao_Paulo");
        user.setDeletionRequestedAt(now);
        user.setDeletedAt(now);
        users.save(user);

        audit.record(userId, "ACCOUNT_DELETED", null, null, "anonymized");
    }

    private void scrubOnboarding(OnboardingProfile profile, Instant now) {
        profile.setGoal(Goal.ORGANIZE);
        profile.setGoals(new ArrayList<>(List.of("ORGANIZE")));
        profile.setFinancialSituation(FinancialSituation.FROM_ZERO);
        profile.setFinancialSituations(new ArrayList<>(List.of("FROM_ZERO")));
        profile.setIncomeCents(null);
        profile.setSavingsCapacityCents(null);
        profile.setEssentialExpensesCents(null);
        profile.setEmergencyReserve(EmergencyReserve.PREFER_NOT);
        profile.setHighInterestDebt(HighInterestDebt.PREFER_NOT);
        profile.setLearningPreference(LearningPreference.MIX);
        profile.setKnowledgeLevel(KnowledgeLevel.ZERO);
        profile.setSpendingTriggers(new ArrayList<>(List.of("NONE")));
        profile.setStudyDays(new ArrayList<>(List.of("MON")));
        profile.setStudyTime("19:00");
        profile.setMonthlySavingsGoalCents(null);
        profile.setEmergencyFundGoalCents(null);
        profile.setHealthScore(null);
        profile.setHealthBand(null);
        profile.setOpportunity(null);
        profile.setRecommendation(null);
        profile.setUpdatedAt(now);
        onboarding.save(profile);
    }

    private void scrubSimulation(Simulation simulation) {
        simulation.setName("Simulação removida");
        simulation.setInitialAmount(BigDecimal.ZERO);
        simulation.setMonthlyContribution(BigDecimal.ZERO);
        simulation.setMonths(0);
        simulation.setAnnualRate(BigDecimal.ZERO);
        simulation.setInflationRate(BigDecimal.ZERO);
        simulation.setFinalAmount(BigDecimal.ZERO);
        simulation.setInvestedAmount(BigDecimal.ZERO);
        simulations.save(simulation);
    }
}
