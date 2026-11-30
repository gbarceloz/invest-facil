import { StyleSheet, View } from "react-native";
import { ArrowRight, BookOpen, Sparkles } from "lucide-react-native";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { palette, spacing, radii } from "@/theme";
import type { NextLesson } from "@/types/api";

interface HeroMissionCardProps {
  next: NextLesson | null | undefined;
  loading: boolean;
  failed: boolean;
  onRetry: () => void;
  onContinue: (slug: string) => void;
  onExplore: () => void;
  onSeeProgress: () => void;
}

export function HeroMissionCard({
  next,
  loading,
  failed,
  onRetry,
  onContinue,
  onExplore,
  onSeeProgress,
}: HeroMissionCardProps) {
  if (loading) {
    return (
      <Card tone="accent">
        <Skeleton width={130} height={24} radius={radii.sm} />
        <Skeleton width="72%" height={28} style={{ marginTop: spacing.md }} />
        <Skeleton width="52%" height={14} style={{ marginTop: spacing.sm }} />
        <Skeleton width="100%" height={48} style={{ marginTop: spacing.lg }} />
      </Card>
    );
  }

  if (failed) {
    return (
      <Card tone="accent">
        <View style={styles.eyebrow}>
          <Sparkles size={12} color={palette.accent} />
          <AppText variant="caption" color={palette.accent}>
            Próxima missão
          </AppText>
        </View>
        <AppText variant="h2" style={styles.title}>
          Não foi possível carregar sua próxima missão.
        </AppText>
        <AppText variant="small" color={palette.textSecondary} style={styles.description}>
          Verifique a conexão e tente novamente. Seu conteúdo continua salvo.
        </AppText>
        <Button
          label="Tentar novamente"
          variant="secondary"
          onPress={onRetry}
          fullWidth
          style={styles.cta}
        />
      </Card>
    );
  }

  if (!next) {
    return (
      <Card tone="accent">
        <View style={styles.topRow}>
          <View style={styles.eyebrow}>
            <Sparkles size={12} color={palette.accent} />
            <AppText variant="caption" color={palette.accent}>
              Jornada concluída
            </AppText>
          </View>
          <View style={styles.iconBadge}>
            <BookOpen size={20} color={palette.accent} />
          </View>
        </View>

        <AppText variant="h1" style={styles.title}>
          Você concluiu as aulas disponíveis.
        </AppText>
        <AppText variant="small" color={palette.textSecondary} style={styles.description}>
          Revise uma trilha, acompanhe seu progresso ou volte para consolidar um conceito.
        </AppText>

        <View style={styles.actions}>
          <Button label="Explorar trilhas" onPress={onExplore} fullWidth />
          <Button
            label="Ver progresso"
            variant="secondary"
            onPress={onSeeProgress}
            fullWidth
          />
        </View>
      </Card>
    );
  }

  const context = [next.categoryName, next.moduleTitle].filter(Boolean).join(" · ");

  return (
    <Card tone="accent">
      <View style={styles.topRow}>
        <View style={styles.eyebrow}>
          <Sparkles size={12} color={palette.accent} />
          <AppText variant="caption" color={palette.accent}>
            Próxima missão
          </AppText>
        </View>
        <View style={styles.iconBadge}>
          <BookOpen size={20} color={palette.accent} />
        </View>
      </View>

      {context ? (
        <AppText variant="caption" color={palette.textMuted} style={styles.context}>
          {context}
        </AppText>
      ) : null}

      <AppText variant="h1" style={styles.title}>
        {next.title}
      </AppText>
      <AppText variant="small" color={palette.textSecondary} style={styles.description}>
        {next.estimatedMin} min · entenda o conceito antes de avançar.
      </AppText>

      <Button
        label="Continuar missão"
        onPress={() => onContinue(next.slug)}
        rightIcon={<ArrowRight size={15} color={palette.black} />}
        fullWidth
        style={styles.cta}
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  eyebrow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: palette.accentBorder,
    backgroundColor: palette.accentWash,
    paddingHorizontal: spacing.xs,
    paddingVertical: 5,
  },
  iconBadge: {
    width: 42,
    height: 42,
    borderRadius: radii.md,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: palette.accentBorder,
    backgroundColor: palette.accentWash,
  },
  context: {
    marginTop: spacing.lg,
    letterSpacing: 0.9,
  },
  title: {
    marginTop: spacing.xs,
    letterSpacing: -0.8,
  },
  description: {
    marginTop: spacing.xs,
    lineHeight: 19,
  },
  cta: {
    marginTop: spacing.lg,
  },
  actions: {
    marginTop: spacing.lg,
    gap: spacing.xs,
  },
});
