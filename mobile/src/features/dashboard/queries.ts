import { useQuery } from "@tanstack/react-query";
import { api, ApiError } from "@/services/api/client";
import { useAuthStore } from "@/stores/auth-store";
import type {
  BitcoinMarketResponse,
  GamificationSummary,
  OnboardingProfile,
  ProgressSummary,
  XpEntry,
} from "@/types/api";

export const queryKeys = {
  gamification: ["gamification", "summary"] as const,
  progress: ["progress", "summary"] as const,
  bitcoin: ["bitcoin", "market"] as const,
  categories: ["content", "categories"] as const,
  xpHistory: ["gamification", "xp"] as const,
  profile: ["users", "me"] as const,
  sessions: ["auth", "sessions"] as const,
  learning: ["learning", "dashboard"] as const,
};

function useAuthenticated(): boolean {
  return useAuthStore((state) => state.status === "authenticated");
}

export function useGamification() {
  const authenticated = useAuthenticated();
  return useQuery({
    queryKey: queryKeys.gamification,
    queryFn: () => api.get<GamificationSummary>("/api/v1/gamification/summary"),
    enabled: authenticated,
    staleTime: 30_000,
    refetchInterval: 60_000,
  });
}

export function useProgressSummary() {
  const authenticated = useAuthenticated();
  return useQuery({
    queryKey: queryKeys.progress,
    queryFn: () => api.get<ProgressSummary>("/api/v1/progress/summary"),
    enabled: authenticated,
    staleTime: 30_000,
    refetchInterval: 60_000,
  });
}

export function useBitcoinMarket() {
  return useQuery({
    queryKey: queryKeys.bitcoin,
    queryFn: () => api.get<BitcoinMarketResponse>("/api/v1/bitcoin/market"),
    staleTime: 60_000,
    refetchInterval: 120_000,
  });
}

export function useOnboardingProfile() {
  const authenticated = useAuthenticated();
  return useQuery({
    queryKey: ["onboarding", "me"],
    queryFn: async () => {
      try {
        return await api.get<OnboardingProfile>("/api/v1/onboarding/me");
      } catch (error) {
        // Backend antigo não tem onboarding: não bloquear nem poluir o dashboard.
        if (
          error instanceof ApiError &&
          (error.status === 404 || error.status === 401)
        ) {
          return { completed: true } satisfies OnboardingProfile;
        }
        throw error;
      }
    },
    enabled: authenticated,
    staleTime: 5 * 60_000,
    retry: false,
  });
}

export function useXpHistory() {
  const authenticated = useAuthenticated();
  return useQuery({
    queryKey: queryKeys.xpHistory,
    queryFn: () => api.get<XpEntry[]>("/api/v1/gamification/xp"),
    enabled: authenticated,
    staleTime: 60_000,
    refetchInterval: 60_000,
  });
}

export function useLearningDashboard() {
  const authenticated = useAuthenticated();
  return useQuery({
    queryKey: queryKeys.learning,
    queryFn: () => api.get<import("@/types/api").LearningDashboard>("/api/v1/learning/dashboard"),
    enabled: authenticated,
    staleTime: 30_000,
    refetchInterval: 60_000,
  });
}
