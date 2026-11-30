import { Pressable, StyleSheet, View } from "react-native";
import { ChevronRight } from "lucide-react-native";
import { AppText } from "./AppText";
import { palette, spacing } from "@/theme";

interface SectionTitleProps {
  title: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function SectionTitle({ title, actionLabel, onAction }: SectionTitleProps) {
  return (
    <View style={styles.container}>
      <AppText variant="h2">{title}</AppText>
      {actionLabel && onAction ? (
        <Pressable
          accessibilityRole="button"
          onPress={onAction}
          hitSlop={8}
          style={styles.action}
        >
          <AppText variant="small" color={palette.accent}>
            {actionLabel}
          </AppText>
          <ChevronRight size={14} color={palette.accent} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.sm,
  },
  action: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
});
