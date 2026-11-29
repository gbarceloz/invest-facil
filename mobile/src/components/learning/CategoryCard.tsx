import { Pressable, StyleSheet, View } from "react-native";
import { ArrowUpRight, BookOpen, Check, ChevronRight } from "lucide-react-native";
import { AppText } from "@/components/ui/AppText";
import { Card } from "@/components/ui/Card";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { palette, radii, spacing } from "@/theme";
import { zeroPad } from "@/utils/format";
import type { Category, CategoryProgress, ModuleSummary } from "@/types/api";

interface CategoryCardProps {
  category: Category;
  index: number;
  progress: CategoryProgress | undefined;
  onOpenModule: (slug: string) => void;
}

export function CategoryCard({ category, index, progress, onOpenModule }: CategoryCardProps) {
  const totalLessons =
    progress?.totalLessons ??
    category.modules.reduce((sum, module) => sum + module.lessonCount, 0);
  const percent = progress?.percent ?? 0;
  const complete = percent === 100;

  return (
    <Card>
      <View style={styles.header}>
        <View style={[styles.index, complete && styles.indexComplete]}>
          {complete ? (
            <Check size={16} color={palette.black} strokeWidth={3} />
          ) : (
            <AppText variant="caption" color={palette.textSecondary} style={styles.indexText}>
              {zeroPad(index + 1)}
            </AppText>
          )}
        </View>

        <View style={styles.info}>
          <AppText variant="caption" color={palette.textMuted} style={styles.level}>
            Nível {zeroPad(index + 1)}
          </AppText>
          <AppText variant="title" style={styles.name}>
            {category.name}
          </AppText>
          <AppText variant="small" color={palette.textMuted} style={styles.meta}>
            {totalLessons} conceitos · {category.modules.length}{" "}
            {category.modules.length === 1 ? "módulo" : "módulos"}
          </AppText>
          <View style={styles.progressRow}>
            <ProgressBar
              value={percent}
              accessibilityLabel={`Progresso em ${category.name}`}
            />
            <AppText variant="small" color={complete ? palette.accent : palette.textMuted} style={styles.percent}>
              {percent}%
            </AppText>
          </View>
        </View>
      </View>

      {category.description ? (
        <AppText
          variant="small"
          color={palette.textSecondary}
          numberOfLines={2}
          style={styles.description}
        >
          {category.description}
        </AppText>
      ) : null}

      <View style={styles.modules}>
        {category.modules.map((module) => (
          <ModuleRow key={module.id} module={module} onPress={onOpenModule} />
        ))}
      </View>
    </Card>
  );
}

function ModuleRow({
  module,
  onPress,
}: {
  module: ModuleSummary;
  onPress: (slug: string) => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${module.title}, ${module.lessonCount} aulas`}
      onPress={() => onPress(module.slug)}
      android_ripple={{ color: "rgba(255,255,255,0.05)" }}
      style={({ pressed }) => [styles.moduleRow, pressed && styles.modulePressed]}
    >
      <BookOpen size={15} color={palette.textMuted} />
      <View style={styles.moduleText}>
        <AppText variant="small" color={palette.text} numberOfLines={1} style={styles.moduleTitle}>
          {module.title}
        </AppText>
        <AppText variant="caption" color={palette.textFaint} style={styles.moduleMeta}>
          {module.lessonCount} {module.lessonCount === 1 ? "aula" : "aulas"}
        </AppText>
      </View>
      {module.lessonCount === 0 ? (
        <ArrowUpRight size={14} color={palette.textFaint} />
      ) : (
        <ChevronRight size={15} color={palette.textMuted} />
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm,
  },
  index: {
    width: 42,
    height: 42,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.surfaceMuted,
    alignItems: "center",
    justifyContent: "center",
  },
  indexComplete: {
    backgroundColor: palette.accent,
    borderColor: palette.accent,
  },
  indexText: {
    fontSize: 10,
    letterSpacing: 1,
  },
  info: {
    flex: 1,
  },
  level: {
    fontSize: 10,
    letterSpacing: 1,
  },
  name: {
    marginTop: 1,
    fontSize: 16,
  },
  meta: {
    marginTop: 1,
    fontSize: 10,
  },
  progressRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
  percent: {
    fontSize: 10,
    minWidth: 30,
    textAlign: "right",
  },
  description: {
    marginTop: spacing.sm,
    lineHeight: 18,
  },
  modules: {
    marginTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: palette.border,
    paddingTop: spacing.xxs,
  },
  moduleRow: {
    minHeight: 46,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.xxs,
    borderRadius: radii.sm,
  },
  modulePressed: {
    backgroundColor: "rgba(255,255,255,0.035)",
  },
  moduleText: {
    flex: 1,
  },
  moduleTitle: {
    fontSize: 12,
    lineHeight: 16,
  },
  moduleMeta: {
    fontSize: 10,
    letterSpacing: 0.7,
    marginTop: 1,
  },
});

