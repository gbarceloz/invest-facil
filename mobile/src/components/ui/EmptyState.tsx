import { StyleSheet, View } from "react-native";
import { Inbox } from "lucide-react-native";
import { AppText } from "./AppText";
import { palette, radii, spacing } from "@/theme";

interface EmptyStateProps {
  title: string;
  description: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
}

export function EmptyState({ title, description, icon, action }: EmptyStateProps) {
  return (
    <View style={styles.container}>
      <View style={styles.icon}>
        {icon ?? <Inbox size={22} color={palette.accent} />}
      </View>
      <AppText variant="h2" align="center">
        {title}
      </AppText>
      <AppText variant="small" color={palette.textSecondary} align="center" style={styles.description}>
        {description}
      </AppText>
      {action ? <View style={styles.action}>{action}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.surface,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.xxl,
  },
  icon: {
    width: 48,
    height: 48,
    borderRadius: radii.md,
    backgroundColor: palette.accentWash,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.md,
  },
  description: {
    marginTop: spacing.xs,
    maxWidth: 320,
  },
  action: {
    marginTop: spacing.lg,
  },
});
