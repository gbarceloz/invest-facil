import { Pressable, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { ArrowRight, BookOpen, Clock, Sparkles } from "lucide-react-native";
import { AppText } from "@/components/ui/AppText";
import { Card } from "@/components/ui/Card";
import { Disclaimer } from "@/components/ui/Disclaimer";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Screen } from "@/components/ui/Screen";
import { Skeleton } from "@/components/ui/Skeleton";
import { StackHeader } from "@/components/ui/StackHeader";
import { useArticles } from "@/features/library/queries";
import { palette, radii, spacing } from "@/theme";

export default function LibraryScreen() {
  const router = useRouter();
  const articlesQuery = useArticles();
  const articles = articlesQuery.data ?? [];

  return (
    <Screen refreshing={articlesQuery.isRefetching} onRefresh={() => void articlesQuery.refetch()}>
      <StackHeader title="Biblioteca" eyebrow="Conteúdo" />

      <View style={styles.header}>
        <AppText variant="display">Conteúdo para entender o porquê</AppText>
        <AppText variant="small" color={palette.textSecondary} style={styles.subtitle}>
          Artigos curtos, com fontes e sem promessas de rentabilidade. Leia antes de decidir.
        </AppText>
      </View>

      <Card tone="accent" style={styles.note}>
        <Sparkles size={17} color={palette.accent} />
        <AppText variant="small" color={palette.textSecondary} style={styles.noteText}>
          A biblioteca complementa as aulas com contexto e fontes. Ela não substitui os
          documentos oficiais dos produtos financeiros que você vier a considerar.
        </AppText>
      </Card>

      {articlesQuery.isLoading && articles.length === 0 ? (
        <View style={styles.list}>
          {Array.from({ length: 4 }).map((_, index) => (
            <Card key={index}>
              <Skeleton width="40%" height={11} />
              <Skeleton width="88%" height={22} style={{ marginTop: spacing.sm }} />
              <Skeleton width="100%" height={13} style={{ marginTop: spacing.xs }} />
              <Skeleton width="60%" height={13} />
              <Skeleton width="35%" height={13} style={{ marginTop: spacing.md }} />
            </Card>
          ))}
        </View>
      ) : articlesQuery.isError && articles.length === 0 ? (
        <ErrorState
          title="Biblioteca indisponível"
          message="Não foi possível carregar os artigos. Verifique a conexão e tente novamente."
          onRetry={() => void articlesQuery.refetch()}
        />
      ) : articles.length === 0 ? (
        <EmptyState
          icon={<BookOpen size={22} color={palette.accent} />}
          title="Nenhum artigo publicado"
          description="A biblioteca ainda não tem conteúdo disponível. Volte em breve."
        />
      ) : (
        <View style={styles.list}>
          {articles.map((article) => (
            <Pressable
              key={article.id}
              accessibilityRole="button"
              accessibilityLabel={`Ler artigo ${article.title}`}
              onPress={() =>
                router.push({
                  pathname: "/biblioteca/[slug]",
                  params: { slug: article.slug },
                })
              }
              android_ripple={{ color: "rgba(255,255,255,0.04)" }}
              style={({ pressed }) => [styles.cardPress, pressed && styles.pressed]}
            >
              <Card>
                <View style={styles.category}>
                  <BookOpen size={12} color={palette.accent} />
                  <AppText variant="caption" color={palette.accent} style={styles.categoryText}>
                    {article.categoryName ?? "Educação financeira"}
                  </AppText>
                </View>
                <AppText variant="h2" style={styles.articleTitle}>
                  {article.title}
                </AppText>
                <AppText
                  variant="small"
                  color={palette.textMuted}
                  numberOfLines={3}
                  style={styles.articleSubtitle}
                >
                  {article.subtitle}
                </AppText>
                <View style={styles.meta}>
                  <View style={styles.reading}>
                    <Clock size={12} color={palette.textMuted} />
                    <AppText variant="caption" color={palette.textMuted} style={styles.readingText}>
                      {article.readingMinutes} min
                    </AppText>
                  </View>
                  <View style={styles.readCta}>
                    <AppText variant="small" color={palette.accent} style={styles.readLabel}>
                      Ler artigo
                    </AppText>
                    <ArrowRight size={13} color={palette.accent} />
                  </View>
                </View>
              </Card>
            </Pressable>
          ))}
        </View>
      )}

      <Disclaimer />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    marginBottom: spacing.md,
  },
  subtitle: {
    marginTop: spacing.xs,
    lineHeight: 19,
    maxWidth: 460,
  },
  note: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.xs,
    marginBottom: spacing.lg,
  },
  noteText: {
    flex: 1,
    lineHeight: 18,
  },
  list: {
    gap: spacing.sm,
  },
  cardPress: {
    borderRadius: radii.lg,
  },
  pressed: {
    opacity: 0.82,
  },
  category: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  categoryText: {
    fontSize: 10,
    letterSpacing: 0.8,
  },
  articleTitle: {
    marginTop: spacing.xs,
    fontSize: 17,
    lineHeight: 23,
  },
  articleSubtitle: {
    marginTop: spacing.xs,
    lineHeight: 18,
  },
  meta: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: spacing.md,
  },
  reading: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  readingText: {
    fontSize: 10,
  },
  readCta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  readLabel: {
    fontSize: 10,
  },
});
