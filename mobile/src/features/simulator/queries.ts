import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/services/api/client";
import { queryKeys } from "@/features/dashboard/queries";
import { useAuthStore } from "@/stores/auth-store";
import type { SavedScenario, ScenarioInput, ScenarioResult } from "@/types/api";

export const simulatorKeys = {
  scenarios: ["simulator", "scenarios"] as const,
};

export function useSavedScenarios() {
  const authenticated = useAuthStore((state) => state.status === "authenticated");
  return useQuery({
    queryKey: simulatorKeys.scenarios,
    queryFn: () => api.get<SavedScenario[]>("/api/v1/simulator/scenarios"),
    enabled: authenticated,
    staleTime: 30_000,
  });
}

export function useCalculateScenario() {
  return useMutation({
    mutationFn: (input: ScenarioInput) =>
      api.post<ScenarioResult>("/api/v1/simulator/calculate", input, { auth: false }),
  });
}

export function useSaveScenario() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { name: string; scenario: ScenarioInput }) =>
      api.post<SavedScenario>("/api/v1/simulator/scenarios", input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: simulatorKeys.scenarios });
      void queryClient.invalidateQueries({ queryKey: queryKeys.gamification });
      void queryClient.invalidateQueries({ queryKey: queryKeys.progress });
    },
  });
}

export function useDeleteScenario() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete<void>(`/api/v1/simulator/scenarios/${id}`),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: simulatorKeys.scenarios });
    },
  });
}
