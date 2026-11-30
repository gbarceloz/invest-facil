import { StyleSheet, View, type ViewProps } from "react-native";
import { palette, radii, shadows, spacing } from "@/theme";

interface CardProps extends ViewProps {
  tone?: "default" | "accent" | "muted";
  padded?: boolean;
}

export function Card({ tone = "default", padded = true, style, ...rest }: CardProps) {
  return (
    <View
      {...rest}
      style={[
        styles.base,
        tone === "accent" && styles.accent,
        tone === "muted" && styles.muted,
        padded && styles.padded,
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  base: {
    backgroundColor: palette.surface,
    borderColor: palette.border,
    borderWidth: 1,
    borderRadius: radii.lg,
    ...shadows.card,
  },
  accent: {
    backgroundColor: "#12110B",
    borderColor: palette.accentBorder,
    ...shadows.accent,
  },
  muted: {
    backgroundColor: palette.surfaceMuted,
  },
  padded: {
    padding: spacing.lg,
  },
});
