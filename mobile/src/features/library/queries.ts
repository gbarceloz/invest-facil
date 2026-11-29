import { useQuery } from "@tanstack/react-query";
import { api } from "@/services/api/client";
import type { ArticleDetail, ArticleSummary } from "@/types/api";

export const articleKeys = {
  list: ["content", "articles"] as const,
  detail: (slug: string) => ["content", "article", slug] as const,
};

export function useArticles() {
  return useQuery({
    queryKey: articleKeys.list,
    queryFn: () => api.get<ArticleSummary[]>("/api/v1/content/articles"),
    staleTime: 5 * 60_000,
  });
}

export function useArticle(slug: string) {
  return useQuery({
    queryKey: articleKeys.detail(slug),
    queryFn: () => api.get<ArticleDetail>(`/api/v1/content/articles/${slug}`),
    staleTime: 10 * 60_000,
    enabled: !!slug,
  });
}
