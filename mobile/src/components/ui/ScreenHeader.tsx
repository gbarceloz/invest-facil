import { StyleSheet, View } from "react-native";
import { AppText } from "./AppText";
import { palette, spacing } from "@/theme";

interface ScreenHeaderProps {
  eyebrow?: string;
  title: string;
  description?: string;
  right?: React.ReactNode;
}

export function ScreenHeader({ eyebrow, title, description, right }: ScreenHeaderProps) {
  return (
    <View style={styles.container}>
      <View style={styles.textBlock}>
        {eyebrow ? (
          <AppText variant="caption" color={palette.accent} style={styles.eyebrow}>
            {eyebrow}
          </AppText>
        ) : null}
        <AppText variant="display" style={styles.title}>
          {title}
        </AppText>
        {description ? (
          <AppText variant="small" color={palette.textSecondary} style={styles.description}>
            {description}
          </AppText>
        ) : null}
      </View>
      {right ? <View style={styles.right}>{right}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: spacing.md,
    paddingTop: spacing.xs,
    paddingBottom: spacing.lg,
  },
  textBlock: {
    flex: 1,
  },
  eyebrow: {
    marginBottom: spacing.xs,
  },
  title: {
    letterSpacing: -1,
  },
  description: {
    marginTop: spacing.xs,
    maxWidth: 420,
  },
  right: {
    paddingTop: spacing.xs,
  },
});
