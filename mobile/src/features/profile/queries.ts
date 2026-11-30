import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/services/api/client";
import { queryKeys } from "@/features/dashboard/queries";
import { useAuthStore } from "@/stores/auth-store";
import type { SessionInfo, User } from "@/types/api";

export function useProfile() {
  const authenticated = useAuthStore((state) => state.status === "authenticated");
  const cachedUser = useAuthStore((state) => state.user);

  return useQuery({
    queryKey: queryKeys.profile,
    queryFn: () => api.get<User>("/api/v1/users/me"),
    enabled: authenticated,
    initialData: cachedUser ?? undefined,
    staleTime: 60_000,
    refetchInterval: 120_000,
  });
}

export function useSessions() {
  const authenticated = useAuthStore((state) => state.status === "authenticated");
  return useQuery({
    queryKey: queryKeys.sessions,
    queryFn: () => api.get<SessionInfo[]>("/api/v1/auth/sessions"),
    enabled: authenticated,
    staleTime: 30_000,
    refetchInterval: 120_000,
  });
}

export function useRevokeSession() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (sessionId: string) =>
      api.delete<void>(`/api/v1/auth/sessions/${sessionId}`),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.sessions });
    },
  });
}

export function useRevokeAllSessions() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api.delete<void>("/api/v1/auth/sessions"),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.sessions });
    },
  });
}
