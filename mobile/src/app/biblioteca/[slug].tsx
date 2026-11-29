import { Linking, Pressable, StyleSheet, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Clock, ExternalLink } from "lucide-react-native";
import { AppText } from "@/components/ui/AppText";
import { Disclaimer } from "@/components/ui/Disclaimer";
import { ErrorState } from "@/components/ui/ErrorState";
import { Screen } from "@/components/ui/Screen";
import { Skeleton } from "@/components/ui/Skeleton";
import { StackHeader } from "@/components/ui/StackHeader";
import { MarkdownLite } from "@/components/learning/MarkdownLite";
import { useArticle } from "@/features/library/queries";
import { palette, radii, spacing } from "@/theme";
import { dateShort } from "@/utils/format";

export default function ArticleScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ slug?: string | string[] }>();
  const slug = Array.isArray(params.slug) ? (params.slug[0] ?? "") : (params.slug ?? "");
  const articleQuery = useArticle(slug);
  const article = articleQuery.data;

  if (articleQuery.isLoading && !article) {
    return (
      <Screen>
        <StackHeader title="Artigo" eyebrow="Biblioteca" />
        <Skeleton width="35%" height={22} radius={radii.sm} />
        <Skeleton width="90%" height={30} style={{ marginTop: spacing.md }} />
        <Skeleton width="70%" height={30} />
        <Skeleton width="100%" height={14} style={{ marginTop: spacing.md }} />
        <Skeleton width="100%" height={180} style={{ marginTop: spacing.lg }} />
      </Screen>
    );
  }

  if (articleQuery.isError || !article) {
    return (
      <Screen>
        <StackHeader title="Artigo" eyebrow="Biblioteca" />
        <ErrorState
          title="Artigo indisponível"
          message="Não foi possível carregar este artigo. Verifique a conexão e tente novamente."
          onRetry={() => void articleQuery.refetch()}
        />
      </Screen>
    );
  }

  return (
    <Screen>
      <StackHeader title="Biblioteca" eyebrow={article.categoryName ?? "Conteúdo"} />

      <View style={styles.header}>
        <View style={styles.badges}>
          <View style={styles.badge}>
            <AppText variant="caption" color={palette.accent} style={styles.badgeText}>
              {article.categoryName ?? "Educação financeira"}
            </AppText>
          </View>
          <View style={styles.reading}>
            <Clock size={12} color={palette.textMuted} />
            <AppText variant="caption" color={palette.textMuted} style={styles.readingText}>
              {article.readingMinutes} min de leitura
            </AppText>
          </View>
        </View>
        <AppText variant="display" style={styles.title}>
          {article.title}
        </AppText>
        <AppText variant="small" color={palette.textSecondary} style={styles.subtitle}>
          {article.subtitle}
        </AppText>
        <AppText variant="caption" color={palette.textFaint} style={styles.published}>
          Publicado em {dateShort(article.publishedAt)}
        </AppText>
      </View>

      <View style={styles.article}>
        <MarkdownLite content={article.contentMd} />

        {article.sourceName || article.sourceUrl ? (
          <View style={styles.source}>
            <AppText variant="caption" color={palette.textMuted} style={styles.sourceLabel}>
              Fonte
            </AppText>
            {article.sourceUrl ? (
              <Pressable
                accessibilityRole="link"
                onPress={() => void Linking.openURL(article.sourceUrl ?? "")}
                style={styles.sourceLink}
              >
                <AppText variant="small" color={palette.accent} numberOfLines={2}>
                  {article.sourceName ?? article.sourceUrl}
                </AppText>
                <ExternalLink size={13} color={palette.accent} />
              </Pressable>
            ) : (
              <AppText variant="small" color={palette.textSecondary}>
                {article.sourceName}
              </AppText>
            )}
          </View>
        ) : null}
      </View>

      <View style={styles.footer}>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.replace("/(tabs)/aprender")}
        >
          <AppText variant="small" color={palette.accent}>
            Voltar ao mapa de aprendizado
          </AppText>
        </Pressable>
        <Disclaimer />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    marginBottom: spacing.lg,
  },
  badges: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    flexWrap: "wrap",
  },
  badge: {
    borderWidth: 1,
    borderColor: palette.accentBorder,
    backgroundColor: palette.accentWash,
    borderRadius: radii.sm,
    paddingHorizontal: spacing.xs,
    paddingVertical: 4,
  },
  badgeText: {
    fontSize: 10,
    letterSpacing: 0.8,
  },
  reading: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  readingText: {
    fontSize: 10,
  },
  title: {
    marginTop: spacing.sm,
    fontSize: 28,
    lineHeight: 34,
  },
  subtitle: {
    marginTop: spacing.xs,
    lineHeight: 19,
  },
  published: {
    marginTop: spacing.sm,
    fontSize: 10,
    letterSpacing: 0.7,
  },
  article: {
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.surface,
    padding: spacing.lg,
  },
  source: {
    marginTop: spacing.xl,
    borderTopWidth: 1,
    borderTopColor: palette.border,
    paddingTop: spacing.md,
  },
  sourceLabel: {
    fontSize: 10,
    letterSpacing: 0.8,
  },
  sourceLink: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: spacing.xs,
  },
  footer: {
    marginTop: spacing.lg,
  },
});
