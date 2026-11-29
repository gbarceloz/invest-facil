import { StyleSheet, View } from "react-native";
import { AppText } from "./AppText";
import { palette, radii, spacing } from "@/theme";

interface StatTileProps {
  label: string;
  value: string;
  hint?: string;
  icon?: React.ReactNode;
  tone?: "default" | "accent";
}

export function StatTile({ label, value, hint, icon, tone = "default" }: StatTileProps) {
  return (
    <View style={[styles.container, tone === "accent" && styles.accent]}>
      <View style={styles.header}>
        <AppText variant="caption" color={palette.textMuted} style={styles.label}>
          {label}
        </AppText>
        {icon ? <View>{icon}</View> : null}
      </View>
      <AppText variant="h2" style={styles.value}>
        {value}
      </AppText>
      {hint ? (
        <AppText variant="small" color={palette.textMuted} numberOfLines={1}>
          {hint}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    minWidth: 140,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.surface,
    padding: spacing.md,
  },
  accent: {
    borderColor: palette.accentBorder,
    backgroundColor: "rgba(250,204,21,0.035)",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.xs,
  },
  label: {
    fontSize: 10,
    letterSpacing: 1,
  },
  value: {
    marginTop: spacing.xs,
    fontSize: 18,
  },
});

