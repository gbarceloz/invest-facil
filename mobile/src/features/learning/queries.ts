import { useQuery } from "@tanstack/react-query";
import { api } from "@/services/api/client";
import { queryKeys } from "@/features/dashboard/queries";
import { useAuthStore } from "@/stores/auth-store";
import type {
  Category,
  LessonDetail,
  LessonStatus,
  ModuleDetail,
  ProgressSummary,
  Quiz,
  SearchResults,
} from "@/types/api";

export function useCategories() {
  return useQuery({
    queryKey: queryKeys.categories,
    queryFn: () => api.get<Category[]>("/api/v1/content/categories"),
    staleTime: 5 * 60_000,
  });
}

export function useContentSearch(term: string) {
  const normalized = term.trim();
  return useQuery({
    queryKey: ["content", "search", normalized],
    queryFn: () =>
      api.get<SearchResults>(
        `/api/v1/content/search?q=${encodeURIComponent(normalized)}`,
      ),
    enabled: normalized.length >= 2,
    staleTime: 60_000,
  });
}

export function useModule(slug: string) {
  return useQuery({
    queryKey: ["content", "module", slug],
    queryFn: () => api.get<ModuleDetail>(`/api/v1/content/modules/${slug}`),
    staleTime: 5 * 60_000,
    enabled: !!slug,
  });
}

export function useLessonDetail(slug: string) {
  return useQuery({
    queryKey: ["content", "lesson", slug],
    queryFn: () => api.get<LessonDetail>(`/api/v1/content/lessons/${slug}`),
    staleTime: 5 * 60_000,
    enabled: !!slug,
  });
}

export function useLessonStatus(lessonId: string | undefined) {
  const authenticated = useAuthStore((state) => state.status === "authenticated");
  return useQuery({
    queryKey: ["progress", "lesson", lessonId],
    queryFn: () => api.get<LessonStatus>(`/api/v1/progress/lessons/${lessonId}`),
    enabled: authenticated && !!lessonId,
    staleTime: 15_000,
  });
}

export function useQuiz(lessonId: string | undefined) {
  const authenticated = useAuthStore((state) => state.status === "authenticated");
  return useQuery({
    queryKey: ["progress", "quiz", lessonId],
    queryFn: () => api.get<Quiz>(`/api/v1/progress/lessons/${lessonId}/quiz`),
    enabled: authenticated && !!lessonId,
    staleTime: 5 * 60_000,
    retry: false,
  });
}

export function useCompletedLessonIds() {
  const authenticated = useAuthStore((state) => state.status === "authenticated");
  return useQuery({
    queryKey: queryKeys.progress,
    queryFn: () => api.get<ProgressSummary>("/api/v1/progress/summary"),
    enabled: authenticated,
    select: (progress) => new Set(progress.completedLessonIds),
    staleTime: 30_000,
  });
}
