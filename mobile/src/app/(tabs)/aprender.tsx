import { useMemo, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { BookOpen, Search, Sparkles, X } from "lucide-react-native";
import { CategoryCard } from "@/components/learning/CategoryCard";
import { AppText } from "@/components/ui/AppText";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { Screen } from "@/components/ui/Screen";
import { ScreenHeader } from "@/components/ui/ScreenHeader";
import { SectionTitle } from "@/components/ui/SectionTitle";
import { Skeleton } from "@/components/ui/Skeleton";
import { TextField } from "@/components/ui/TextField";
import { useProgressSummary } from "@/features/dashboard/queries";
import { useCategories, useContentSearch } from "@/features/learning/queries";
import { palette, radii, spacing } from "@/theme";

export default function LearningMapScreen() {
  const router = useRouter();
  const categoriesQuery = useCategories();
  const progressQuery = useProgressSummary();

  const [searchInput, setSearchInput] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const searchQuery = useContentSearch(searchTerm);

  const categories = categoriesQuery.data ?? [];
  const progress = progressQuery.data;
  const searchResults = searchQuery.data;
  const searching = searchQuery.isFetching;
  const searchActive = searchTerm.trim().length >= 2;

  const categoriesWithProgress = useMemo(() => {
    const bySlug = new Map((progress?.categories ?? []).map((item) => [item.slug, item]));
    return categories.map((category) => ({
      category,
      progress: bySlug.get(category.slug),
    }));
  }, [categories, progress]);

  const financial = categoriesWithProgress.filter(
    ({ category }) => category.slug !== "cripto",
  );
  const crypto = categoriesWithProgress.filter(
    ({ category }) => category.slug === "cripto",
  );

  const loading = categoriesQuery.isLoading && categories.length === 0;
  const failed = categoriesQuery.isError && categories.length === 0;
  const refreshing = categoriesQuery.isRefetching || progressQuery.isRefetching;

  const refresh = () => {
    void Promise.all([categoriesQuery.refetch(), progressQuery.refetch()]);
  };

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <ScreenHeader
        eyebrow="Sua jornada"
        title="Mapa de aprendizado"
        description="Avance etapa por etapa. Cada conceito prepara o próximo — sem pressa e sem atalhos."
      />

      <View style={styles.searchWrap}>
        <TextField
          value={searchInput}
          onChangeText={setSearchInput}
          placeholder="Buscar aulas, termos e cripto…"
          leftIcon={<Search size={17} color={palette.textMuted} />}
          returnKeyType="search"
          onSubmitEditing={() => setSearchTerm(searchInput.trim())}
          autoCorrect={false}
        />
        {searchInput.length > 0 ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Limpar busca"
            onPress={() => {
              setSearchInput("");
              setSearchTerm("");
            }}
            hitSlop={8}
            style={styles.clear}
          >
            <X size={16} color={palette.textMuted} />
          </Pressable>
        ) : null}
      </View>

      {searchActive ? (
        <Card style={styles.searchCard}>
          <View style={styles.searchHeader}>
            <AppText variant="title">Resultados para “{searchTerm}”</AppText>
            {searching ? (
              <AppText variant="caption" color={palette.textMuted} style={styles.searchCount}>
                buscando…
              </AppText>
            ) : (
              <AppText variant="caption" color={palette.textMuted} style={styles.searchCount}>
                {(searchResults?.lessons.length ?? 0) + (searchResults?.articles.length ?? 0)}
              </AppText>
            )}
          </View>
          {searchQuery.isError ? (
            <AppText variant="small" color={palette.danger} style={styles.searchEmpty}>
              Não foi possível buscar agora.
            </AppText>
          ) : searchResults && searchResults.lessons.length + searchResults.articles.length === 0 && !searching ? (
            <AppText variant="small" color={palette.textMuted} style={styles.searchEmpty}>
              Nenhum resultado encontrado.
            </AppText>
          ) : (
            <View style={styles.searchResults}>
              {searchResults?.lessons.map((lesson) => (
                <Pressable
                  key={lesson.id}
                  accessibilityRole="button"
                  onPress={() =>
                    router.push({ pathname: "/aula/[slug]", params: { slug: lesson.slug } })
                  }
                  style={({ pressed }) => [styles.searchRow, pressed && styles.searchRowPressed]}
                >
                  <BookOpen size={15} color={palette.accent} />
                  <AppText variant="small" numberOfLines={1} style={styles.searchTitle}>
                    {lesson.title}
                  </AppText>
                </Pressable>
              ))}
              {searchResults?.articles.map((article) => (
                <Pressable
                  key={article.id}
                  accessibilityRole="button"
                  onPress={() =>
                    router.push({
                      pathname: "/biblioteca/[slug]",
                      params: { slug: article.slug },
                    })
                  }
                  style={({ pressed }) => [styles.searchRow, pressed && styles.searchRowPressed]}
                >
                  <Sparkles size={15} color={palette.accent} />
                  <AppText variant="small" numberOfLines={1} style={styles.searchTitle}>
                    {article.title}
                  </AppText>
                </Pressable>
              ))}
            </View>
          )}
        </Card>
      ) : null}

      {!failed && (progress || categories.length > 0) ? (
        <Card style={styles.overview}>
          <View style={styles.overviewHeader}>
            <AppText variant="caption" color={palette.textMuted} style={styles.overviewLabel}>
              Progresso geral
            </AppText>
            <AppText variant="small" color={palette.accent}>
              {progress?.percent ?? 0}%
            </AppText>
          </View>
          <View style={styles.overviewRow}>
            <View style={styles.overviewNumbers}>
              <AppText variant="h1" style={styles.overviewValue}>
                {progress?.completedLessons ?? 0} de {progress?.totalLessons ?? 0}
              </AppText>
              <AppText variant="small" color={palette.textMuted}>
                aulas concluídas
              </AppText>
            </View>
            <View style={styles.overviewBar}>
              <ProgressBar
                value={progress?.percent ?? 0}
                accessibilityLabel="Progresso geral do aprendizado"
              />
            </View>
          </View>
        </Card>
      ) : null}

      {loading ? (
        <View style={styles.list}>
          {Array.from({ length: 3 }).map((_, index) => (
            <Card key={index}>
              <View style={styles.skeletonHeader}>
                <Skeleton width={42} height={42} radius={radii.md} />
                <View style={styles.skeletonText}>
                  <Skeleton width="55%" height={16} />
                  <Skeleton width="75%" height={11} />
                  <Skeleton width="100%" height={6} radius={3} />
                </View>
              </View>
              <Skeleton width="100%" height={90} style={{ marginTop: spacing.md }} />
            </Card>
          ))}
        </View>
      ) : failed ? (
        <ErrorState
          title="Mapa indisponível"
          message="Não foi possível carregar as trilhas. Verifique sua conexão e tente novamente."
          onRetry={refresh}
        />
      ) : categories.length === 0 ? (
        <EmptyState
          icon={<BookOpen size={22} color={palette.accent} />}
          title="Nenhuma trilha publicada"
          description="O catálogo ainda não tem conteúdo disponível. Tente novamente em instantes."
          action={undefined}
        />
      ) : (
        <View style={styles.list}>
          {financial.length > 0 ? (
            <View>
              <SectionTitle title="Mercado financeiro" />
              <View style={styles.cards}>
                {financial.map(({ category, progress: categoryProgress }, index) => (
                  <CategoryCard
                    key={category.id}
                    category={category}
                    index={index}
                    progress={categoryProgress}
                    onOpenModule={(slug) =>
                      router.push({ pathname: "/modulo/[slug]", params: { slug } })
                    }
                  />
                ))}
              </View>
            </View>
          ) : null}

          {crypto.length > 0 ? (
            <View>
              <SectionTitle title="Bitcoin e cripto" />
              <View style={styles.cards}>
                {crypto.map(({ category, progress: categoryProgress }, index) => (
                  <CategoryCard
                    key={category.id}
                    category={category}
                    index={index}
                    progress={categoryProgress}
                    onOpenModule={(slug) =>
                      router.push({ pathname: "/modulo/[slug]", params: { slug } })
                    }
                  />
                ))}
              </View>
            </View>
          ) : null}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  searchWrap: {
    marginBottom: spacing.md,
    position: "relative",
  },
  clear: {
    position: "absolute",
    right: 12,
    top: 0,
    bottom: 0,
    justifyContent: "center",
  },
  searchCard: {
    marginBottom: spacing.lg,
  },
  searchHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  searchCount: {
    fontSize: 10,
  },
  searchResults: {
    gap: 2,
  },
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    minHeight: 42,
    paddingHorizontal: spacing.xxs,
    borderRadius: radii.sm,
  },
  searchRowPressed: {
    backgroundColor: "rgba(255,255,255,0.035)",
  },
  searchTitle: {
    flex: 1,
  },
  searchEmpty: {
    paddingVertical: spacing.sm,
  },
  overview: {
    marginBottom: spacing.lg,
  },
  overviewHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  overviewLabel: {
    fontSize: 10,
  },
  overviewRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: spacing.lg,
    marginTop: spacing.xs,
  },
  overviewNumbers: {
    flexShrink: 0,
  },
  overviewValue: {
    fontSize: 22,
    lineHeight: 28,
  },
  overviewBar: {
    flex: 1,
    paddingBottom: 5,
  },
  list: {
    gap: spacing.xl,
  },
  cards: {
    gap: spacing.sm,
  },
  skeletonHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm,
  },
  skeletonText: {
    flex: 1,
    gap: spacing.xs,
  },
});

