import { ActivityIndicator, Pressable, StyleSheet, View, type ViewStyle } from "react-native";
import { AppText } from "./AppText";
import { palette, radii, spacing } from "@/theme";

type Variant = "primary" | "secondary" | "ghost" | "danger";
type Size = "sm" | "md" | "lg";

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: Variant;
  size?: Size;
  disabled?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  style?: ViewStyle;
  accessibilityHint?: string;
}

const heights: Record<Size, number> = { sm: 40, md: 48, lg: 52 };

export function Button({
  label,
  onPress,
  variant = "primary",
  size = "md",
  disabled = false,
  loading = false,
  fullWidth = false,
  leftIcon,
  rightIcon,
  style,
  accessibilityHint,
}: ButtonProps) {
  const inactive = disabled || loading;
  const foreground =
    variant === "primary"
      ? palette.black
      : variant === "danger"
        ? palette.danger
        : variant === "ghost"
          ? palette.textSecondary
          : palette.text;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: inactive, busy: loading }}
      accessibilityHint={accessibilityHint}
      disabled={inactive}
      onPress={onPress}
      android_ripple={
        variant === "primary"
          ? { color: "rgba(0,0,0,0.12)" }
          : { color: "rgba(255,255,255,0.06)" }
      }
      style={({ pressed }) => [
        styles.base,
        { minHeight: heights[size] },
        variantStyles[variant],
        fullWidth && styles.fullWidth,
        inactive && styles.inactive,
        pressed && !inactive && styles.pressed,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={foreground} />
      ) : (
        <View style={styles.content}>
          {leftIcon}
          <AppText
            variant="title"
            color={foreground}
            style={styles.label}
            numberOfLines={1}
          >
            {label}
          </AppText>
          {rightIcon}
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.md,
    paddingHorizontal: spacing.lg,
    overflow: "hidden",
  },
  content: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.xs,
  },
  label: {
    fontSize: 14,
  },
  fullWidth: {
    width: "100%",
  },
  inactive: {
    opacity: 0.62,
  },
  pressed: {
    opacity: 0.82,
    transform: [{ scale: 0.995 }],
  },
});

const variantStyles: Record<Variant, ViewStyle> = {
  primary: {
    backgroundColor: palette.accent,
  },
  secondary: {
    backgroundColor: palette.surfaceRaised,
    borderWidth: 1,
    borderColor: palette.borderStrong,
  },
  ghost: {
    backgroundColor: "transparent",
  },
  danger: {
    backgroundColor: palette.dangerWash,
    borderWidth: 1,
    borderColor: "rgba(248,113,113,0.28)",
  },
};
