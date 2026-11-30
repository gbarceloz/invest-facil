import { StyleSheet, View } from "react-native";
import { AlertCircle, AlertTriangle, CheckCircle2, Info } from "lucide-react-native";
import { AppText } from "./AppText";
import { palette, radii, spacing } from "@/theme";

type Tone = "error" | "success" | "info" | "warning";

interface AlertProps {
  children: string;
  tone?: Tone;
}

const toneStyles = {
  error: { background: palette.dangerWash, border: "rgba(248,113,113,0.28)", color: palette.danger },
  success: { background: palette.successWash, border: "rgba(52,211,153,0.28)", color: palette.success },
  info: { background: palette.infoWash, border: "rgba(56,189,248,0.28)", color: palette.info },
  warning: { background: palette.accentWash, border: palette.accentBorder, color: palette.accent },
} as const;

const icons = {
  error: AlertCircle,
  success: CheckCircle2,
  info: Info,
  warning: AlertTriangle,
} as const;

export function Alert({ children, tone = "error" }: AlertProps) {
  const Icon = icons[tone];
  const colors = toneStyles[tone];

  return (
    <View
      accessibilityRole={tone === "error" ? "alert" : "text"}
      style={[
        styles.container,
        { backgroundColor: colors.background, borderColor: colors.border },
      ]}
    >
      <Icon size={16} color={colors.color} />
      <AppText variant="small" color={colors.color} style={styles.text}>
        {children}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.xs,
    borderWidth: 1,
    borderRadius: radii.md,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
  },
  text: {
    flex: 1,
  },
});
